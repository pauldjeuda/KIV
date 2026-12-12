import { IonPage } from '@ionic/react';
import type { ReactNode } from 'react';

/** Cadre commun des écrans : page Ionic, zones de sécurité (encoche, barre de gestes), contenu des maquettes. */
export default function Screen({ topBg, bg, children, sheet, tabs }: { topBg?: string; bg?: string; children: ReactNode; sheet?: boolean; tabs?: boolean }) {
  return (
    <IonPage className={(sheet ? 'kiva-sheet ' : '') + (tabs ? 'has-tabs' : '')} style={{ background: bg || '#FEFAEF' }}>
      <div className="kiva-screen" style={{ background: bg || '#FEFAEF' }}>
        <div className="kiva-top" style={{ background: topBg || bg || '#FEFAEF' }} />
        <div className="kiva-body">{children}</div>
        <div className="kiva-bottom" style={{ background: bg || '#FEFAEF' }} />
      </div>
    </IonPage>
  );
}
