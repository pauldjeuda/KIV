import { IonPage, useIonRouter } from '@ionic/react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BEHAVIORS } from '../behaviors';
import { autoToggle } from '../behaviors/dom';

/** Cadre commun des écrans : page Ionic, zones de sécurité (encoche, barre de gestes), contenu des maquettes. */
export default function Screen({ name, topBg, bg, children, sheet, tabs }: { name?: string; topBg?: string; bg?: string; children: ReactNode; sheet?: boolean; tabs?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const ionRouter = useIonRouter();
  // le routeur change d'identité à chaque navigation : on le garde dans une référence pour que les comportements
  // ne soient lancés qu'une seule fois par écran (ils modifient la page et ne supportent pas d'être relancés)
  const live = useRef(ionRouter);
  live.current = ionRouter;
  const [router] = useState(() => ({ push: (...a: Parameters<typeof ionRouter.push>) => live.current.push(...a), goBack: () => live.current.goBack(), canGoBack: () => live.current.canGoBack() }));
  // avant l'affichage : sur un téléphone lent, un appui rapide sur « Enregistrer » quittait sinon l'écran sans rien noter
  useLayoutEffect(() => {
    const b = name ? BEHAVIORS[name] : undefined;
    if (!ref.current) return;
    // une erreur dans un comportement ne doit jamais laisser un écran blanc : l'écran reste affiché tel quel
    let c1: void | (() => void);
    try { c1 = b?.(ref.current, { router }); } catch (e) { console.error('Comportement', name, e); }
    let c2: () => void = () => undefined;
    try { c2 = autoToggle(ref.current); } catch (e) { console.error('autoToggle', name, e); }
    return () => { try { c1?.(); } catch { /* rien */ } c2(); };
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
