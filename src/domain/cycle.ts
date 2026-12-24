// Moteur de cycle : calculs purs. La date du jour est toujours passée en paramètre. Tout est une estimation.
import { gap, plus } from './periods';

export const DEFAULT_CYCLE = 28;
export const DEFAULT_PERIOD = 5;
export const MIN_CYCLE = 18;
export const MAX_CYCLE = 60;
export const LUTEAL = 14;
export const MIN_CYCLES_FOR_OVULATION = 3;
export const MAX_SPREAD = 8;

const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y); const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

export type Analysis = {
  lastStart: string | null;
  /** Durées de cycle retenues (18 à 60 jours), les 6 dernières. */
  cycles: number[];
  cycleLength: number;
  /** true quand la durée vient de la valeur par défaut (28 jours). */
  isDefault: boolean;
  /** Durée des règles : médiane des 6 dernières séries terminées, sinon 5 jours. */
  periodLength: number;
  /** true quand la durée des règles vient de la valeur par défaut. */
  periodIsDefault: boolean;
  spread: number;
  nextStart: string | null;
  /** Fourchette de la prochaine date quand les cycles varient. */
  nextRange: [string, string] | null;
  /** Ovulation et fertilité : seulement avec 3 cycles et une variation sous 8 jours. */
  reliable: boolean;
  ovulation: string | null;
  fertile: [string, string] | null;
  /** Si les cycles varient trop (8 jours ou plus), on ne donne qu'une fourchette. */
  ovulationRange: [string, string] | null;
  /** Jours avant les prochaines règles (négatif = en retard). */
  daysUntilNext: number | null;
  delayDays: number;
  /** Plus de 7 jours de retard : conseil neutre de consulter. */
  consultAdvice: boolean;
  /** Un écart proche du double de la durée habituelle : des règles ont peut-être été oubliées. */
  missingHint: boolean;
};

export const MAX_PERIOD = 14;

/** `starts` : premiers jours de règles (AAAA-MM-JJ), `today` : date du jour, `durees` : durées en jours des règles terminées. */
export function analyse(starts: string[], today: string, durees: number[] = []): Analysis {
  const per = durees.filter((n) => n >= 1 && n <= MAX_PERIOD).slice(-6);
  const s = [...new Set(starts)].sort();
  const gaps = s.slice(1).map((d, i) => gap(d, s[i]));
  const valid = gaps.filter((g) => g >= MIN_CYCLE && g <= MAX_CYCLE).slice(-6);
  const isDefault = valid.length === 0;
  const cycleLength = isDefault ? DEFAULT_CYCLE : median(valid);
  const spread = valid.length ? Math.max(...valid) - Math.min(...valid) : 0;
  const lastStart = s.length ? s[s.length - 1] : null;
  const reliable = valid.length >= MIN_CYCLES_FOR_OVULATION && spread < MAX_SPREAD;
  const nextStart = lastStart ? plus(lastStart, cycleLength) : null;
  const ranged = valid.length >= 2 && spread > 0;
  const nextRange: [string, string] | null = lastStart && ranged ? [plus(lastStart, Math.min(...valid)), plus(lastStart, Math.max(...valid))] : null;
  const ovulation = reliable && nextStart ? plus(nextStart, -LUTEAL) : null;
  const ovulationRange: [string, string] | null =
    !reliable && valid.length >= MIN_CYCLES_FOR_OVULATION && lastStart ? [plus(lastStart, Math.min(...valid) - LUTEAL), plus(lastStart, Math.max(...valid) - LUTEAL)] : null;
  const daysUntilNext = nextStart ? gap(nextStart, today) : null;
  const delayDays = daysUntilNext !== null && daysUntilNext < 0 ? -daysUntilNext : 0;
  const ref = isDefault ? DEFAULT_CYCLE : cycleLength;
  const missingHint = gaps.slice(-1).some((g) => g >= ref * 1.8 && g <= ref * 2.2) || (lastStart !== null && gap(today, lastStart) >= ref * 1.8 && gap(today, lastStart) <= ref * 2.2);
  return {
    lastStart, cycles: valid, cycleLength, isDefault, periodLength: per.length ? median(per) : DEFAULT_PERIOD, periodIsDefault: !per.length, spread,
    nextStart, nextRange, reliable, ovulation,
    fertile: ovulation ? [plus(ovulation, -5), plus(ovulation, 1)] : null,
    ovulationRange, daysUntilNext, delayDays, consultAdvice: delayDays > 7, missingHint,
  };
}

/** Jour du cycle (1 = premier jour des règles), ou null sans règles notées ou si la date précède. */
export function cycleDayOf(a: Analysis, on: string): number | null {
  if (!a.lastStart) return null;
  const d = gap(on, a.lastStart) + 1;
  return d >= 1 ? d : null;
}

export type DayKind = 'notees' | 'prevues' | 'fertile' | 'ovulation' | null;
/** Type d'un jour pour le calendrier : règles notées, puis estimations du prochain cycle seulement. */
export function dayKind(a: Analysis, on: string, noted: Set<string>, today: string): DayKind {
  if (noted.has(on)) return 'notees';
  if (!a.nextStart || a.delayDays > 0) return null;
  if (on === a.ovulation) return 'ovulation';
  if (a.fertile && on >= a.fertile[0] && on <= a.fertile[1]) return 'fertile';
  if (on > today && on >= a.nextStart && on < plus(a.nextStart, a.periodLength)) return 'prevues';
  return null;
}

export type Phase = { nom: string; texte: string };
export function phaseOf(a: Analysis, day: number): Phase {
  const ov = a.cycleLength - LUTEAL + 1;
  if (day <= a.periodLength) return { nom: 'Phase menstruelle', texte: 'Reposez-vous si besoin, hydratez-vous.' };
  if (!a.reliable) return { nom: 'Votre cycle', texte: 'Les dates sont des estimations. Notez vos règles pour les affiner.' };
  if (day < ov - 1) return { nom: 'Phase folliculaire', texte: 'L’énergie remonte souvent en douceur.' };
  if (day <= ov + 1) return { nom: 'Ovulation estimée', texte: 'Période la plus fertile du cycle.' };
  return { nom: 'Phase lutéale', texte: 'Un peu de fatigue est fréquente. Écoutez votre corps.' };
}
