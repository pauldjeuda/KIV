import { useEffect } from 'react';
import { useIonRouter } from '@ionic/react';
import { lock } from '../behaviors/verrou';

/** Rouvre l'écran du code quand l'application revient après un moment en arrière-plan. */
export default function LockWatcher() {
  const router = useIonRouter();
  useEffect(() => {
    const h = () => {
      if (/^\/(code|splash)/.test(window.location.pathname)) return;
      lock.mode = 'unlock'; router.push('/code', 'root', 'replace');
    };
    window.addEventListener('kiva:lock', h);
    return () => window.removeEventListener('kiva:lock', h);
  }, [router]);
  return null;
}
