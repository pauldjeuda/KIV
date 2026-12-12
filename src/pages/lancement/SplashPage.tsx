import { useEffect } from 'react';
import { useIonRouter } from '@ionic/react';
import Splash from './Splash';
import { getState } from '../../data/store';
import { lock } from '../../behaviors/verrou';

/** Ouverture : 2 s puis introduction (ou accueil si déjà faite). */
export default function SplashPage() {
  const router = useIonRouter();
  useEffect(() => {
    const t = window.setTimeout(() => { lock.mode = 'unlock'; router.push(getState().onboarded ? (getState().code ? '/code' : '/tabs/accueil') : '/bienvenue', 'root', 'replace'); }, 2000);
    return () => window.clearTimeout(t);
  }, [router]);
  return <Splash />;
}
