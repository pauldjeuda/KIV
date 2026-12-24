import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ecrituresEnEchec, reessayer, surEchec } from '../data/ecritures';
import { showToast } from './toast';

/** Bandeau qui reste affiché tant qu'une saisie n'a pas pu être écrite dans la base du téléphone. */
export default function EcritureHost() {
  const [echec, setEchec] = useState(ecrituresEnEchec());
  const [occupe, setOccupe] = useState(false);
  useEffect(() => surEchec(setEchec), []);
  if (!echec) return null;
  const go = async () => { setOccupe(true); const ok = await reessayer(); setOccupe(false); showToast(ok ? 'Vos saisies sont enregistrées' : 'Toujours pas enregistré. Vérifiez l’espace libre du téléphone.'); };
  return createPortal(
    <div role="alert" data-ecriture style={{ position: 'fixed', left: 12, right: 12, top: 'calc(env(safe-area-inset-top, 0px) + 10px)', zIndex: 100001, background: '#A32D1D', color: '#FFFFFF', borderRadius: 22, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'Nunito,sans-serif', fontSize: 14, lineHeight: 1.35, fontWeight: 700, boxShadow: '0 8px 24px rgba(18,31,73,.25)' }}>
      <span style={{ flex: 1 }}>Vos dernières saisies ne sont pas encore enregistrées. Ne fermez pas Kiva.</span>
      <button type="button" disabled={occupe} onClick={() => void go()} style={{ border: 0, borderRadius: 18, minHeight: 44, padding: '0 14px', background: '#FFFFFF', color: '#A32D1D', fontFamily: 'inherit', fontWeight: 800, fontSize: 14 }}>Réessayer</button>
    </div>,
    document.body,
  );
}
