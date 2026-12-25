import type { ReactNode } from 'react';
import Screen from './Screen';
import A from './A';

/** Écran simple dans le style des maquettes : bandeau de couleur, titre, feuille crème aux coins ronds. */
export default function Feuille({ name, titre, sous, bg, retour, children }: { name: string; titre: string; sous?: string; bg: string; retour: string; children: ReactNode }) {
  return (
    <Screen name={name} topBg={bg} bg="#FEFAEF">
      <div style={{ width: '100%', height: '100%', overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', background: '#FEFAEF', color: '#121F49', fontFamily: 'Nunito,sans-serif' }}>
        <div style={{ flexShrink: 0, background: bg, padding: '14px 22px 40px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <A to={retour} aria-label="Retour" style={{ width: 44, height: 44, borderRadius: 22, background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"><path d="M15 5l-7 7 7 7" fill="none" stroke="#121F49" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </A>
          <h1 style={{ margin: 0, fontFamily: "'Baloo 2',sans-serif", fontWeight: 800, fontSize: 27, lineHeight: 1.15 }}>{titre}</h1>
          {sous && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}>{sous}</p>}
        </div>
        <div style={{ flex: 1, marginTop: -24, borderRadius: '34px 34px 0 0', background: '#FEFAEF', padding: '22px 18px calc(28px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 12 }}>{children}</div>
      </div>
    </Screen>
  );
}
