import { useEffect, useState } from 'react';
import { hideToast, onToast, type ToastMsg } from './toast';

/** Hauteur cachée par le clavier (iPhone : la page garde sa taille quand il s'ouvre). */
function useClavier() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const v = window.visualViewport; if (!v) return;
    const lire = () => { const c = v.scale > 1.01 ? 0 : window.innerHeight - v.height - v.offsetTop; setH(c > 80 ? Math.round(c) : 0); };
    lire(); v.addEventListener('resize', lire); v.addEventListener('scroll', lire);
    return () => { v.removeEventListener('resize', lire); v.removeEventListener('scroll', lire); };
  }, []);
  return h;
}

export default function ToastHost() {
  const [t, setT] = useState<ToastMsg | null>(null);
  useEffect(() => onToast(setT), []);
  const clavier = useClavier();
  if (!t) return null;
  return (
    <div className="kiva-toast-host" style={clavier ? { bottom: clavier + 12 } : undefined}>
      <div role="status" key={t.id} className="kiva-toast">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" style={{ display: 'block', flexShrink: 0 }}><path d="M5 12l5 5 9-10" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span style={{ flex: 1 }}>{t.text}</span>
        {t.action && <button type="button" onClick={() => { t.action!.run(); hideToast(); }}>{t.action.label}</button>}
      </div>
    </div>
  );
}
