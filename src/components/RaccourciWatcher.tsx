import { useEffect, useRef } from 'react';
import { useIonRouter } from '@ionic/react';
import { useLocation } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { cheminRaccourci } from '../data/raccourcis';

const PRET = /^\/(?!splash|code|bienvenue|confidentialite|ensemble|objectif|compte|connexion|creer-compte|recuperation|permission|etat)/;

/** Ouvre l'écran demandé par le widget ou par un appui long sur l'icône. Jamais avant le code : on attend l'écran qui suit. */
export default function RaccourciWatcher() {
  const router = useIonRouter(), { pathname } = useLocation();
  const attente = useRef<{ p: string; t: number } | null>(null), ici = useRef(pathname), r = useRef(router);
  ici.current = pathname; r.current = router;
  const essayer = useRef(() => {
    const a = attente.current; if (!a || !PRET.test(ici.current)) return;
    attente.current = null;
    if (Date.now() - a.t < 300_000 && a.p !== ici.current) r.current.push(a.p, 'forward');
  });
  useEffect(() => {
    let vivant = true, dernier = '', quand = 0;
    // un court délai laisse le verrou s'afficher d'abord quand Kiva revient après un moment
    const recevoir = (url?: string) => { const p = cheminRaccourci(url); if (!vivant || !p || (url === dernier && Date.now() - quand < 1500)) return; dernier = url!; quand = Date.now(); attente.current = { p, t: quand }; window.setTimeout(() => vivant && essayer.current(), 400); };
    const h = CapApp.addListener('appUrlOpen', (e) => recevoir(e.url));
    void CapApp.getLaunchUrl().then((u) => recevoir(u?.url)).catch(() => undefined);
    return () => { vivant = false; void h.then((x) => x.remove()); };
  }, []);
  useEffect(() => { const t = window.setTimeout(() => essayer.current(), 400); return () => window.clearTimeout(t); }, [pathname]);
  return null;
}
