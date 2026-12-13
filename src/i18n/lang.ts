// Langue de l'application. Gardée dans localStorage pour être connue dès le démarrage (avant le chargement des réglages).
export type Langue = 'fr' | 'en';
const lire = (): Langue => { try { return localStorage.getItem('kiva.lang') === 'en' ? 'en' : 'fr'; } catch { return 'fr'; } };
export const LANG: Langue = lire();
export const estAnglais = LANG === 'en';
/** Change la langue puis recharge l'application : tout est affiché dans la nouvelle langue au redémarrage. */
export function changerLangue(l: Langue) {
  try { localStorage.setItem('kiva.lang', l); } catch { /* rien */ }
  window.location.reload();
}
