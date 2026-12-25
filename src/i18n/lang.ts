// Langue de l'application. Gardée dans localStorage pour être connue dès le démarrage (avant le chargement des réglages).
/**
 * Langues camerounaises : un fichier par langue dans src/i18n/langues/. Déposer un fichier suffit pour qu'elle apparaisse.
 * `base` : langue affichée quand une phrase n'est pas encore traduite (français ou anglais). `relu` : relu par une personne qui parle la langue.
 */
export type FichierLangue = { nom: string; base: 'fr' | 'en'; relu: boolean; code: string; textes: Record<string, string> };
const fichiers = import.meta.glob<{ default: FichierLangue }>('./langues/*.json', { eager: true });
export const LANGUES: FichierLangue[] = Object.values(fichiers).map((m) => m.default).filter((l) => l && l.code && Object.keys(l.textes ?? {}).length);
/** 'fr', 'en' ou le code d'une langue de LANGUES. */
export type Langue = string;
const lire = (): Langue => { try { const l = localStorage.getItem('kiva.lang') ?? 'fr'; return l === 'en' || LANGUES.some((x) => x.code === l) ? l : 'fr'; } catch { return 'fr'; } };
export const LANG: Langue = lire();
/** La langue camerounaise choisie, sinon null. */
export const LOCALE: FichierLangue | null = LANGUES.find((x) => x.code === LANG) ?? null;
/** Vrai quand les phrases sans traduction locale s'affichent en anglais. */
export const estAnglais = LANG === 'en' || LOCALE?.base === 'en';
/** Vrai dès que l'affichage n'est plus en français : il faut remplacer les textes. */
export const estTraduit = LANG !== 'fr';
/** Change la langue puis recharge l'application : tout est affiché dans la nouvelle langue au redémarrage. */
export function changerLangue(l: Langue) {
  try { localStorage.setItem('kiva.lang', l); } catch { /* rien */ }
  window.location.reload();
}
