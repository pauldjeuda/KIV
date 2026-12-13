import { useEffect } from 'react';
import { useIonRouter } from '@ionic/react';
import { surChangement } from '../data/reseau';
import { miseAJourDisponible } from '../data/miseajour';
import { etat } from '../data/etat';

const LIBRE = (p: string) => !/^\/(splash|bienvenue|confidentialite|ensemble|objectif|compte|code|code-sms|connexion|creer-compte|recuperation|permission-notifications|etat|demo)/.test(p) && p !== '/';

/**
 * Réseau : l'application marche sans. On montre l'écran « hors connexion » une seule fois par session, quand le réseau se perd,
 * et on propose une mise à jour une fois par ouverture (jamais pendant le code ou l'introduction).
 */
export default function ReseauWatcher() {
  const router = useIonRouter();
  useEffect(() => {
    const stop = surChangement((connecte) => {
      if (connecte || etat.horsLigneMontre || !LIBRE(window.location.pathname)) return;
      etat.horsLigneMontre = true; router.push('/etat/hors-ligne', 'forward');
    });
    let annule = false;
    const propose = async () => {
      if (etat.majRefusee) return;
      const info = await miseAJourDisponible();
      if (annule || !info) return;
      etat.maj = info;
      if (LIBRE(window.location.pathname)) router.push('/etat/mise-a-jour', 'forward');
      else window.setTimeout(() => { if (!annule && !etat.majRefusee && LIBRE(window.location.pathname)) router.push('/etat/mise-a-jour', 'forward'); }, 15000);
    };
    const t = window.setTimeout(() => void propose(), 4000);
    // retour dans l'application : on revérifie, au plus une fois par heure
    let derniere = Date.now();
    const retour = () => { if (document.visibilityState === 'visible' && Date.now() - derniere > 3600_000) { derniere = Date.now(); void propose(); } };
    document.addEventListener('visibilitychange', retour);
    return () => { annule = true; window.clearTimeout(t); document.removeEventListener('visibilitychange', retour); stop(); };
  }, [router]);
  return null;
}
