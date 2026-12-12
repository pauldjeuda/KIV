import { IonPage, useIonRouter } from '@ionic/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { BEHAVIORS } from '../behaviors';
import { autoToggle } from '../behaviors/dom';

/** Cadre commun des écrans : page Ionic, zones de sécurité (encoche, barre de gestes), contenu des maquettes. */
export default function Screen({ name, topBg, bg, children, sheet, tabs }: { name?: string; topBg?: string; bg?: string; children: ReactNode; sheet?: boolean; tabs?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useIonRouter();
  useEffect(() => {
    const b = name ? BEHAVIORS[name] : undefined;
    if (!ref.current) return;
    const c1 = b?.(ref.current, { router });
    const c2 = autoToggle(ref.current);
    return () => { c1?.(); c2(); };
  }, [name, router]);
  return (
    <IonPage className={(sheet ? 'kiva-sheet ' : '') + (tabs ? 'has-tabs' : '')} style={{ background: bg || '#FEFAEF' }}>
      <div className="kiva-screen" style={{ background: bg || '#FEFAEF' }}>
        <div className="kiva-top" style={{ background: topBg || bg || '#FEFAEF' }} />
        <div className="kiva-body" ref={ref}>{children}</div>
        <div className="kiva-bottom" style={{ background: bg || '#FEFAEF' }} />
      </div>
    </IonPage>
  );
}
