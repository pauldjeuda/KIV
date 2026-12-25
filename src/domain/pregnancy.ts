// Grossesse : tout est une estimation. Terme = dernières règles + 280 jours. Semaines d'aménorrhée (SA) révolues.
import { gap, plus } from './periods';
import { NAISSANCE_MIN, PREMATURE, TERME_DEPASSE } from './seuils';

export const TERM_DAYS = 280;
export const MIN_WEEK = 4;
export const MAX_WEEK = 42;

export type Pregnancy = {
  lmp: string; dueDate: string;
  /** semaines révolues et jours en plus */
  weeks: number; days: number;
  trimester: 1 | 2 | 3;
  /** semaines restantes jusqu'au terme (0 au minimum) */
  remaining: number;
  /** vrai avant 4 semaines : trop tôt pour afficher une semaine */
  tresTot: boolean;
  /** vrai à partir de 41 semaines : un contrôle à la maternité est conseillé */
  termePasse: boolean;
  /** vrai après 42 semaines révolues : on demande si l'accouchement a eu lieu au lieu de continuer à compter */
  overdue: boolean;
};

export const dueFromLmp = (lmp: string) => plus(lmp, TERM_DAYS);
export const lmpFromDue = (due: string) => plus(due, -TERM_DAYS);

export function trimesterOf(week: number): 1 | 2 | 3 { return week <= 13 ? 1 : week <= 27 ? 2 : 3; }

export function pregnancy(lmp: string, today: string): Pregnancy {
  const d = gap(today, lmp);
  const weeks = Math.floor(d / 7);
  return { lmp, dueDate: dueFromLmp(lmp), weeks, days: ((d % 7) + 7) % 7, trimester: trimesterOf(Math.min(Math.max(weeks, 1), 42)), remaining: Math.max(0, Math.ceil((TERM_DAYS - d) / 7)), tresTot: weeks < MIN_WEEK, termePasse: weeks >= TERME_DEPASSE, overdue: weeks > MAX_WEEK };
}

/** Une date de dernières règles est acceptable : pas dans le futur, pas plus de 300 jours dans le passé. */
export function validLmp(lmp: string, today: string) { const d = gap(today, lmp); return d >= 0 && d <= 300; }
/** Un terme est acceptable : entre aujourd'hui et 280 jours plus tard (un terme un peu dépassé reste accepté jusqu'à 14 jours). */
export function validDue(due: string, today: string) { const d = gap(due, today); return d >= -14 && d <= TERM_DAYS; }

/** D'où vient le terme : l'échographie et le soignant passent avant le calcul de Kiva. */
export type SourceTerme = 'regles' | 'soignant' | 'echographie';
/** Jours à ajouter au terme quand le cycle habituel n'est pas de 28 jours. 0 si les cycles ne sont pas assez réguliers. */
export function decalageCycle(a: { cycles: number[]; cycleLength: number }): number {
  if (a.cycles.length < 3 || Math.max(...a.cycles) - Math.min(...a.cycles) > 8) return 0;
  return Math.max(-7, Math.min(21, a.cycleLength - 28));
}
/** « 12 SA + 3 j », « 12+3 », « 12 semaines » : nombre de jours, ou null si ce n'est pas lisible ou pas possible. */
export function lireSemaines(texte: string): number | null {
  const n = (texte.match(/\d+/g) ?? []).map(Number);
  if (!n.length || n.length > 2 || n[0] < 4 || n[0] > 42 || (n[1] ?? 0) > 6) return null;
  return n[0] * 7 + (n[1] ?? 0);
}
/** Dernières règles équivalentes, d'après l'âge de la grossesse le jour de l'échographie. */
export const lmpFromEcho = (jourEcho: string, ageJours: number) => plus(jourEcho, -ageJours);

/** Une date de naissance va-t-elle avec cette grossesse ? */
export function controleNaissance(lmp: string | null, naissance: string, today: string): 'ok' | 'futur' | 'trop-tot' | 'trop-tard' {
  if (naissance > today) return 'futur';
  if (!lmp) return 'ok';
  const age = gap(naissance, lmp);
  return age < NAISSANCE_MIN ? 'trop-tot' : age > 45 * 7 ? 'trop-tard' : 'ok';
}
/** Terme d'origine si le bébé est né avant 37 semaines, sinon null. */
export const termeSiPremature = (lmp: string | null, naissance: string) => (lmp && gap(naissance, lmp) < PREMATURE ? dueFromLmp(lmp) : null);

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const monthYear = (iso: string) => `${MOIS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
