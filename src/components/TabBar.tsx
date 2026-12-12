import { IonTabBar, IonTabButton, useIonRouter } from '@ionic/react';
import { useLocation } from 'react-router';
import { createPortal } from 'react-dom';

const ic = (d: string, w = 2) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" style={{ display: 'block', flexShrink: 0 }}>
    <path d={d} fill="none" stroke="#365766" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const HIDE = ['/tabs/explorer/', '/tabs/calendrier/analyses', '/tabs/moi/'];

export default function TabBar() {
  const router = useIonRouter();
  const { pathname } = useLocation();
  const hidden = HIDE.some((h) => pathname.startsWith(h));
  const plusBtn = !hidden && pathname.startsWith('/tabs') && (
    <button type="button" className="kiva-plus" aria-label="Ajouter une saisie" onClick={() => router.push('/saisie', 'forward')}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" style={{ display: 'block' }}><path d="M12 5v14M5 12h14" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
  );
  return (
    <>
    {plusBtn && createPortal(plusBtn, document.body)}
    <IonTabBar slot="bottom" className={'kiva-tabs' + (hidden ? ' hidden' : '')}>
      <IonTabButton tab="accueil" href="/tabs/accueil">
        {ic('M4 11L12 4l8 7v9H4zM10 20v-6h4v6', 2.4)}Accueil<span className="dot" aria-hidden="true" />
      </IonTabButton>
      <IonTabButton tab="calendrier" href="/tabs/calendrier">
        {ic('M5 6h14v14H5zM5 10h14M9 3v5M15 3v5')}Calendrier<span className="dot" aria-hidden="true" />
      </IonTabButton>
      <IonTabButton tab="explorer" href="/tabs/explorer">
        {ic('M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.500l-2 5-5 2 2-5z')}Explorer<span className="dot" aria-hidden="true" />
      </IonTabButton>
      <IonTabButton tab="moi" href="/tabs/moi">
        {ic('M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1-9 15-9 16 0')}Moi<span className="dot" aria-hidden="true" />
      </IonTabButton>
    </IonTabBar>
    </>
  );
}
