import { txt } from '../../behaviors/dom'; // le texte français d'origine, même quand l'écran est traduit
import { useEffect, useRef, useState } from 'react';
import { useIonRouter } from '@ionic/react';
import Otp from './Otp';
import { showToast } from '../../components/toast';
import { withWait } from '../../components/wait';
import { CODE_LONGUEUR, MESSAGE_CODE_FAUX, demanderCode, emailEnAttente, masquer, verifierCode } from '../../data/codeMail';
import { getState, setState } from '../../data/store';
import { prenomDepuisNom } from '../../domain/auth';

const ATTENTE = 60;

/** /code-sms : saisie du code à 6 chiffres reçu par e-mail. Le nom de la route reste « code-sms » (il est déjà dans les liens). */
export default function CodeSmsPage() {
  const router = useIonRouter();
  const [digits, setDigits] = useState('');
  const [bad, setBad] = useState(false);
  const [reste, setReste] = useState(ATTENTE);
  const host = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const occupe = useRef(false);
  const st = useRef({ digits, bad, reste });
  st.current = { digits, bad, reste };

  // compte à rebours avant un nouvel envoi
  useEffect(() => { const t = window.setInterval(() => setReste((r) => Math.max(0, r - 1)), 1000); return () => window.clearInterval(t); }, []);

  // 4 cases de la maquette -> 6 cases (un peu plus étroites pour tenir sur l'écran)
  useEffect(() => {
    const group = host.current!.querySelector<HTMLElement>('[role=group]');
    if (!group || group.children.length >= CODE_LONGUEUR) return;
    while (group.children.length < CODE_LONGUEUR) group.appendChild(group.children[0].cloneNode(true));
    group.style.gap = '8px'; group.setAttribute('aria-label', `Code à ${CODE_LONGUEUR} chiffres`);
    for (const b of [...group.children] as HTMLElement[]) { b.style.width = '48px'; b.style.height = '64px'; b.style.borderRadius = '18px'; }
  }, []);

  // adresse affichée, chiffres dans les cases, message d'erreur, compte à rebours
  useEffect(() => {
    const root = host.current!;
    const boxes = [...root.querySelectorAll<HTMLElement>('[role=group] > span')];
    boxes.forEach((b, i) => {
      b.textContent = digits[i] ?? '';
      b.style.borderColor = bad ? '#A32D1D' : i === Math.min(digits.length, CODE_LONGUEUR - 1) ? '#121F49' : '#E5DDD0';
    });
    const sub = root.querySelector('h1')?.nextElementSibling as HTMLElement | null;
    if (sub) sub.textContent = emailEnAttente() ? `Envoyé à ${masquer(emailEnAttente())}. Regardez aussi dans vos spams.` : 'Envoyé à votre adresse e-mail. Regardez aussi dans vos spams.';
    const p = boxes[0]?.parentElement?.nextElementSibling as HTMLElement | null; // texte sous les cases
    if (p) {
      if (!p.dataset.orig) p.dataset.orig = p.innerHTML;
      if (bad) { p.setAttribute('role', 'alert'); p.style.cssText = 'margin:0;text-align:center;font-weight:800;font-size:14px;color:#A32D1D'; p.textContent = 'Ce code ne correspond pas. Vérifiez l’e-mail.'; }
      else {
        p.removeAttribute('role'); p.style.cssText = 'margin:0;font-size:13px;line-height:1.5;color:#365766'; p.innerHTML = p.dataset.orig;
        const t = p.querySelector('span'); if (t) t.textContent = reste > 0 ? `Nouvel envoi possible dans 0:${String(reste).padStart(2, '0')}` : 'Vous pouvez demander un nouveau code';
      }
    }
  }, [digits, bad, reste]);

  useEffect(() => {
    const root = host.current!;
    const group = root.querySelector<HTMLElement>('[role=group]');
    const focus = () => { if (st.current.bad) { setDigits(''); setBad(false); } input.current?.focus(); };
    group?.addEventListener('click', focus);
    const valider = [...root.querySelectorAll<HTMLElement>('a')].find((a) => /^Valider/.test(txt(a)));
    const h = async (e: Event) => {
      e.preventDefault(); e.stopPropagation();
      const d = st.current.digits;
      if (!emailEnAttente()) { showToast('Entrez d’abord votre adresse e-mail'); router.push('/compte', 'back', 'replace'); return; }
      if (d.length < CODE_LONGUEUR) { showToast(`Entrez les ${CODE_LONGUEUR} chiffres reçus par e-mail`); focus(); return; }
      if (occupe.current) return;
      occupe.current = true; showToast('Vérification…');
      const r = await verifierCode(d);
      occupe.current = false;
      if (r.ok) {
        const c = r.valeur;
        setState({ compte: c, prenom: getState().prenom || prenomDepuisNom(c.nom) });
        showToast('Connectée');
        withWait(600, () => router.push('/permission-notifications', 'forward'));
      } else if (r.message === MESSAGE_CODE_FAUX) setBad(true);
      else showToast(r.message);
    };
    valider?.addEventListener('click', h, true);
    const resend = [...root.querySelectorAll<HTMLElement>('a')].find((a) => /Je n.ai rien reçu/.test(txt(a)));
    const r = async (e: Event) => {
      e.preventDefault(); e.stopPropagation();
      if (!emailEnAttente()) { showToast('Entrez d’abord votre adresse e-mail'); router.push('/compte', 'back', 'replace'); return; }
      if (st.current.reste > 0) { showToast(`Patientez encore ${st.current.reste} secondes`); return; }
      if (occupe.current) return;
      occupe.current = true;
      const res = await demanderCode(emailEnAttente());
      occupe.current = false;
      if (!res.ok) { showToast(res.message); return; }
      showToast('Nouveau code envoyé'); setReste(ATTENTE); setDigits(''); setBad(false); focus();
    };
    resend?.addEventListener('click', r, true);
    return () => { group?.removeEventListener('click', focus); valider?.removeEventListener('click', h, true); resend?.removeEventListener('click', r, true); };
  }, [bad, router]);

  return (
    <div ref={host} style={{ display: 'contents' }}>
      <Otp />
      <input
        ref={input}
        aria-label={`Code à ${CODE_LONGUEUR} chiffres`}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={CODE_LONGUEUR}
        value={digits}
        onChange={(e) => { setDigits(e.target.value.replace(/\D/g, '').slice(0, CODE_LONGUEUR)); if (bad) setBad(false); }}
        style={{ position: 'fixed', opacity: 0, pointerEvents: 'none', left: 0, top: 0, width: 1, height: 1 }}
      />
    </div>
  );
}
