import { setState } from '../data/store';

type Router = { push: (p: string, d?: any, a?: any) => void; goBack: () => void; canGoBack: () => boolean };
const INTRO = ['/bienvenue', '/confidentialite', '/ensemble', '/objectif', '/compte', '/code-sms', '/connexion', '/creer-compte', '/recuperation', '/permission-notifications', '/code'];

/** Navigation : de l'introduction vers l'accueil, on repart de zéro (le retour ne ramène jamais à l'introduction). */
export function goTo(router: Router, path: string) {
  if (path === '/tabs/accueil' && INTRO.includes(window.location.pathname)) {
    setState({ onboarded: true });
    router.push('/tabs/accueil', 'root', 'replace');
    return;
  }
  router.push(path, 'forward');
}
