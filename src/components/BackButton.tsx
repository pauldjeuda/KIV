import { useEffect, useRef } from 'react';
import { useIonRouter } from '@ionic/react';
import { fermerFenetres } from './prompt';
import { lock } from '../behaviors/verrou';
import { App as CapApp } from '@capacitor/app';

const TAB_ROOTS = ['/tabs/calendrier', '/tabs/explorer', '/tabs/moi'];

/** Retour Android : ferme clavier, feuille ou alerte, puis revient ; depuis un autre onglet, va à l'accueil ; sur l'accueil, quitte. */
export default function BackButton() {
  const router = useIonRouter();
  const ref = useRef(router);
  ref.current = router;

  useEffect(() => {
    // Un seul écouteur pour toute la vie de l'app ; le chemin est lu au moment de l'appui.
    const onBack = () => {
      const r = ref.current;
      const pathname = window.location.pathname;
      const el = document.activeElement as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA)$/.test(el.tagName)) { el.blur(); return; }
      if (fermerFenetres()) return; // une fenêtre ouverte se ferme d'abord
      if (!window.dispatchEvent(new CustomEvent('kiva:back', { cancelable: true }))) return; // alerte ou feuille gérée par l'écran
      if (pathname === '/tabs/accueil' || pathname === '/splash' || pathname === '/bienvenue' || (pathname === '/code' && lock.mode === 'unlock')) { void CapApp.exitApp(); return; }
      const toAccueil = () => { const t = document.querySelector<HTMLElement>('ion-tab-button[tab=accueil]'); if (t) t.click(); else r.push('/tabs/accueil', 'back', 'replace'); };
      if (TAB_ROOTS.includes(pathname)) { toAccueil(); return; }
      if (r.canGoBack()) r.goBack();
      else r.push(pathname.startsWith('/tabs/explorer/') ? '/tabs/explorer' : '/tabs/accueil', 'back', 'replace');
    };
    const sub = CapApp.addListener('backButton', onBack);
    window.addEventListener('kiva:hardwareback', onBack);
    return () => { void sub.then((s) => s.remove()); window.removeEventListener('kiva:hardwareback', onBack); };
  }, []);
  return null;
}
