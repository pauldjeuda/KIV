import { DICT as ANGLAIS, MOTIFS as MOTIFS_ANGLAIS } from './en';
import { LOCALE, type FichierLangue } from './lang';

/**
 * Traduction de l'interface : les écrans sont écrits en français ; dans une autre langue, chaque texte affiché est remplacé
 * par sa traduction (dictionnaire exact, puis modèles avec {} pour les textes qui contiennent un nombre ou un nom).
 * Un texte sans traduction reste en français (jamais de texte vide) et est noté dans `window.__nonTraduits`.
 */
const MOIS: Record<string, string> = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December' };
const JOURS: Record<string, string> = { dimanche: 'Sunday', lundi: 'Monday', mardi: 'Tuesday', mercredi: 'Wednesday', jeudi: 'Thursday', vendredi: 'Friday', samedi: 'Saturday' };
const ABR: Record<string, string> = { janv: 'Jan', févr: 'Feb', avr: 'Apr', juil: 'Jul', sept: 'Sep', oct: 'Oct', nov: 'Nov', déc: 'Dec', lun: 'Mon', mar: 'Tue', mer: 'Wed', jeu: 'Thu', ven: 'Fri', sam: 'Sat', dim: 'Sun' };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type Modele = { re: RegExp; en: string };
const modele = ([fr, en]: readonly [string, string]): Modele => ({ re: new RegExp('^' + fr.split('{}').map(esc).join('([\\s\\S]*?)') + '$'), en });
const VIDE: Record<string, string> = Object.create(null);
let dict: Record<string, string>, modeles: Modele[], anglais: boolean;
/** La langue camerounaise passe d'abord ; ce qui lui manque reste dans sa langue de base (anglais ou français). */
export function preparer(l: FichierLangue | null) {
  anglais = !l || l.base === 'en';
  const paires = Object.entries(l?.textes ?? {}).filter(([, v]) => v.trim());
  dict = Object.assign(Object.create(null), anglais ? ANGLAIS : VIDE, Object.fromEntries(paires.filter(([k]) => !k.includes('{}'))));
  modeles = [...paires.filter(([k]) => k.includes('{}')).map(modele), ...(anglais ? MOTIFS_ANGLAIS.map(modele) : [])];
}
preparer(LOCALE);

/** Dates écrites par l'application (« 5 décembre 2026 », « Mardi 12 », « mai 2026 ») : on remplace les noms de mois et de jours. */
function dates(s: string): string | null {
  let touche = false;
  const r = s.replace(/\p{L}+/gu, (w) => { const k = w.toLowerCase(); const v = MOIS[k] ?? JOURS[k]; if (v) { touche = true; return v; } return w; });
  return touche && !/[àâçéèêëîïôûùüœ]/i.test(r.replace(/\bé\b/g, '')) ? r : null;
}

export function traduire(texte: string): string | null {
  const m = texte.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m || !m[2]) return null;
  const [, av, c, ap] = m;
  const t = coeur(c);
  return t === null ? null : av + t + ap;
}

function coeur(c: string): string | null {
  const exact = dict[c];
  if (exact !== undefined) return exact;
  // détail d'une saisie (« Règles : Flux moyen · brun ») : chaque morceau est traduit séparément
  if (c.length < 200 && c.includes(' · ')) {
    const morceaux = c.split(' · '); const out = morceaux.map((x) => coeur(x));
    if (out.every((x, i) => x !== null || /^[\d\s.,/:h–-]*$/.test(morceaux[i]))) return out.map((x, i) => x ?? morceaux[i]).join(' · ');
  }
  // plusieurs lignes, toutes connues : chacune est traduite seule (un modèle avalerait la suite)
  if (c.includes('\n')) { const l = c.split('\n'), out = l.map((x) => (x.trim() ? coeur(x.trim()) : x)); if (out.every((x) => x !== null)) return out.join('\n'); }
  for (const { re, en } of modeles) {
    const x = c.match(re);
    if (x) { let i = 0; return en.replace(/\{\}/g, () => { const g = x[++i] ?? ''; return coeur(g) ?? g; }); }
  }
  // plusieurs lignes ou plusieurs phrases séparées par une ligne vide
  if (c.includes('\n')) {
    const lignes = c.split('\n'); const out = lignes.map((l) => (l.trim() ? coeur(l.trim()) ?? l : l));
    return out.some((x, i) => x !== lignes[i]) ? out.join('\n') : null;
  }
  // liste séparée par des virgules (« Crampes, Fatigue ») : chaque morceau est traduit
  if (c.includes(', ')) {
    const morceaux = c.split(', '); const out = morceaux.map((x) => coeur(x) ?? x);
    if (out.some((x, i) => x !== morceaux[i])) return out.join(', ');
  }
  if (!anglais) return null; // langue de base française : les dates restent en français
  const d = dates(c);
  if (d) return d;
  const ab = ABR[c.toLowerCase().replace(/\.$/, '')];
  return ab ?? null;
}

/** Pour les essais : un texte sans traduction qui ressemble à du français. */
export const nonTraduits = new Set<string>();
const FR = /[àâçéèêëîïôûùüœÀÉÈÊ]|\b(le|la|les|un|une|des|vous|votre|vos|pour|avec|dans|sur|pas|est|et|de|du|ce|cette|mon|mes|ma|je|jour|jours|semaine|règles|bébé|aucun|aucune|ajouter|supprimer|enregistrer)\b/i;
export function noterNonTraduit(t: string) { const c = t.trim(); if (c.length > 2 && FR.test(c) && !/^\d/.test(c)) { nonTraduits.add(c); (window as unknown as { __nonTraduits?: string[] }).__nonTraduits = [...nonTraduits]; } }
