import { useEffect } from 'react';
import { useIonRouter } from '@ionic/react';
import { lock } from '../behaviors/verrou';
import { fermerFenetres } from './prompt';

/** Rouvre l'écran du code quand l'application revient après un moment en arrière-plan. */
export default function LockWatcher() {
  const router = useIonRouter();
  useEffect(() => {
    const h = () => {
      const ici = window.location.pathname;
      fermerFenetres(); // une note ou un message ouvert ne doit pas rester lisible par-dessus l'écran du code
      if (ici === '/splash') return;
      if (ici === '/code') { if (lock.mode !== 'unlock') window.location.replace('/'); return; } // changement de code en cours : on repart de l'ouverture
      lock.retour = ici === '/code-sms' ? ici : null;
      lock.mode = 'unlock'; router.push('/code', 'root', 'replace');
    };
    window.addEventListener('kiva:lock', h);
    return () => window.removeEventListener('kiva:lock', h);
  }, [router]);
  return null;
}
