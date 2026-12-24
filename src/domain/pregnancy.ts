// Grossesse : tout est une estimation. Terme = dernières règles + 280 jours. Semaines d'aménorrhée (SA) révolues.
import { gap, plus } from './periods';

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
  /** vrai si la date est hors de l'intervalle plausible (avant 4 SA, après 42 SA) */
  outOfRange: boolean;
  /** vrai après 42 semaines révolues : on demande si l'accouchement a eu lieu au lieu de continuer à compter */
  overdue: boolean;
};

export const dueFromLmp = (lmp: string) => plus(lmp, TERM_DAYS);
export const lmpFromDue = (due: string) => plus(due, -TERM_DAYS);

export function trimesterOf(week: number): 1 | 2 | 3 { return week <= 13 ? 1 : week <= 27 ? 2 : 3; }

export function pregnancy(lmp: string, today: string): Pregnancy {
  const d = gap(today, lmp);
  const weeks = Math.floor(d / 7);
  return { lmp, dueDate: dueFromLmp(lmp), weeks, days: ((d % 7) + 7) % 7, trimester: trimesterOf(Math.min(Math.max(weeks, 1), 42)), remaining: Math.max(0, Math.ceil((TERM_DAYS - d) / 7)), outOfRange: weeks < MIN_WEEK || weeks > MAX_WEEK, overdue: weeks > MAX_WEEK };
}

/** Une date de dernières règles est acceptable : pas dans le futur, pas plus de 300 jours dans le passé. */
export function validLmp(lmp: string, today: string) { const d = gap(today, lmp); return d >= 0 && d <= 300; }
/** Un terme est acceptable : entre aujourd'hui et 280 jours plus tard (un terme un peu dépassé reste accepté jusqu'à 14 jours). */
export function validDue(due: string, today: string) { const d = gap(due, today); return d >= -14 && d <= TERM_DAYS; }

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const monthYear = (iso: string) => `${MOIS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
