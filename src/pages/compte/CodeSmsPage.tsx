import { useEffect, useRef, useState } from 'react';
import { useIonRouter } from '@ionic/react';
import Otp from './Otp';
import { showToast } from '../../components/toast';
import { withWait } from '../../components/wait';

const BON_CODE = '4921';

/** /code-sms : saisie du code à 4 chiffres. 4921 est accepté ; tout autre code affiche l'état d'erreur. */
export default function CodeSmsPage() {
  const router = useIonRouter();
  const [digits, setDigits] = useState('');
  const [bad, setBad] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const st = useRef({ digits, bad });
  st.current = { digits, bad };

  // peint les chiffres dans les cases de la maquette
  useEffect(() => {
    const root = host.current!;
    const boxes = [...root.querySelectorAll<HTMLElement>('[role=group] > span')];
    boxes.forEach((b, i) => {
      b.textContent = digits[i] ?? '';
      b.style.borderColor = bad ? '#A32D1D' : i === Math.min(digits.length, 3) ? '#121F49' : '#E5DDD0';
    });
    const p = boxes[0]?.parentElement?.nextElementSibling as HTMLElement | null; // texte sous les cases
    if (p) {
      if (!p.dataset.orig) p.dataset.orig = p.innerHTML;
      if (bad) { p.setAttribute('role', 'alert'); p.style.cssText = 'margin:0;text-align:center;font-weight:800;font-size:14px;color:#A32D1D'; p.textContent = 'Ce code ne correspond pas. Vérifiez le SMS.'; }
      else { p.removeAttribute('role'); p.style.cssText = 'margin:0;font-size:13px;line-height:1.5;color:#365766'; p.innerHTML = p.dataset.orig; }
    }
  }, [digits, bad]);

  useEffect(() => {
    const root = host.current!;
    const group = root.querySelector<HTMLElement>('[role=group]');
    const focus = () => { if (st.current.bad) { setDigits(''); setBad(false); } input.current?.focus(); };
    group?.addEventListener('click', focus);
    const valider = [...root.querySelectorAll<HTMLElement>('a')].find((a) => /^Valider/.test(a.textContent ?? ''));
    const h = (e: Event) => {
      e.preventDefault(); e.stopPropagation();
      const d = st.current.digits;
      if (d.length < 4) { showToast('Entrez les 4 chiffres reçus par SMS'); focus(); return; }
      if (d === BON_CODE) withWait(900, () => router.push('/permission-notifications', 'forward'));
      else setBad(true);
    };
    valider?.addEventListener('click', h, true);
    const resend = [...root.querySelectorAll<HTMLElement>('a')].find((a) => /Je n.ai rien reçu/.test(a.textContent ?? ''));
    const r = (e: Event) => { e.preventDefault(); e.stopPropagation(); showToast('Nouveau code envoyé (code d’essai : 4921)'); setDigits(''); setBad(false); focus(); };
    resend?.addEventListener('click', r, true);
    return () => { group?.removeEventListener('click', focus); valider?.removeEventListener('click', h, true); resend?.removeEventListener('click', r, true); };
  }, [bad, router]);

  return (
    <div ref={host} style={{ display: 'contents' }}>
      <Otp />
      <input
        ref={input}
        aria-label="Code à 4 chiffres"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={4}
        value={digits}
        onChange={(e) => { setDigits(e.target.value.replace(/\D/g, '').slice(0, 4)); if (bad) setBad(false); }}
        style={{ position: 'fixed', opacity: 0, pointerEvents: 'none', left: 0, top: 0, width: 1, height: 1 }}
      />
    </div>
  );
}
