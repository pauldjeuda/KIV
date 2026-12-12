import { useEffect } from 'react';
import { useIonRouter } from '@ionic/react';
import { App as CapApp } from '@capacitor/app';
import { useLocation } from 'react-router';

/** Retour Android : ferme clavier, feuille ou alerte, puis revient ; depuis un autre onglet, va à l'accueil ; sur l'accueil, quitte. */
export default function BackButton() {
  const router = useIonRouter();
  const { pathname } = useLocation();
  useEffect(() => {
    const sub = CapApp.addListener('backButton', () => {
      const el = document.activeElement as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA)$/.test(el.tagName)) { el.blur(); return; }
      const ev = new CustomEvent('kiva:back', { cancelable: true });
      if (!window.dispatchEvent(ev)) return; // une alerte ou une feuille l'a pris en charge
      if (pathname === '/tabs/accueil' || pathname === '/splash' || pathname === '/bienvenue') { void CapApp.exitApp(); return; }
      if (['/tabs/calendrier', '/tabs/explorer', '/tabs/moi'].includes(pathname)) { router.push('/tabs/accueil', 'back', 'replace'); return; }
      if (router.canGoBack()) router.goBack(); else router.push('/tabs/accueil', 'root', 'replace');
    });
    return () => { void sub.then((s) => s.remove()); };
  }, [pathname, router]);
  return null;
}
