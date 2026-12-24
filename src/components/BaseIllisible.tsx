import { useState } from 'react';
import Traducteur from '../i18n/Traducteur';
import image from '../assets/Erreur-1.svg';

/** La base du téléphone ne s'ouvre pas. Rien n'est effacé ni écrit : on l'explique et on propose de réessayer. */
export default function BaseIllisible({ reessayer }: { reessayer: () => Promise<void> }) {
  const [occupe, setOccupe] = useState(false);
  const [essais, setEssais] = useState(0);
  const go = async () => { setOccupe(true); try { await reessayer(); } finally { setOccupe(false); setEssais((n) => n + 1); } };
  return (
    <div role="alert" style={{ minHeight: '100%', boxSizing: 'border-box', background: '#FEFAEF', color: '#121F49', fontFamily: 'Nunito,sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 'calc(24px + env(safe-area-inset-top)) 28px calc(24px + env(safe-area-inset-bottom))', textAlign: 'center' }}>
      <img src={image} alt="" width="200" height="200" />
      <h1 style={{ margin: 0, fontFamily: "'Baloo 2',sans-serif", fontWeight: 800, fontSize: 25, lineHeight: 1.15 }}>Vos données ne s’ouvrent pas</h1>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Kiva n’a rien effacé et n’écrira rien tant que vos données ne sont pas lues.</p>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Réessayez, puis redémarrez votre téléphone si cela continue. Ne désinstallez pas Kiva : cela effacerait vos données.</p>
      {essais > 0 && !occupe && <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#A32D1D' }}>Vos données ne s’ouvrent toujours pas.</p>}
      <button type="button" disabled={occupe} onClick={() => void go()} style={{ width: '100%', height: 56, border: 0, borderRadius: 28, background: '#EA6122', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 800, fontSize: 19, opacity: occupe ? 0.6 : 1 }}>{occupe ? 'Un instant…' : 'Réessayer'}</button>
      <Traducteur />
    </div>
  );
}
