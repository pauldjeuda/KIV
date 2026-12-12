// Estimations de cycle à partir du premier jour des dernières règles (exemple : cycle de 28 jours, règles de 5 jours).
import { addDays, diffDays, parse, today } from './dates';

export const CYCLE = 28;
export const REGLES = 5;

export type DayKind = 'notees' | 'prevues' | 'fertile' | 'ovulation' | null;

export function cycleDay(start: string, on: Date = today()) {
  return ((diffDays(on, parse(start)) % CYCLE) + CYCLE) % CYCLE + 1;
}
export function nextPeriod(start: string, on: Date = today()) {
  const s = parse(start);
  let n = addDays(s, CYCLE);
  while (diffDays(n, on) < 0) n = addDays(n, CYCLE);
  return n;
}
export function phase(day: number) {
  if (day <= REGLES) return { nom: 'Phase menstruelle', texte: 'Reposez-vous si besoin, hydratez-vous.' };
  if (day <= 13) return { nom: 'Phase folliculaire', texte: 'L’énergie remonte souvent en douceur.' };
  if (day <= 15) return { nom: 'Ovulation estimée', texte: 'Période la plus fertile du cycle.' };
  return { nom: 'Phase lutéale', texte: 'Un peu de fatigue est fréquente. Écoutez votre corps.' };
}
/** Type d'un jour pour le calendrier, d'après les règles notées et le cycle estimé. */
export function dayKind(d: Date, start: string | null, noted: Set<string>, key: string): DayKind {
  if (noted.has(key)) return 'notees';
  if (!start) return null;
  const off = diffDays(d, parse(start));
  const pos = ((off % CYCLE) + CYCLE) % CYCLE; // 0 = premier jour des règles
  if (diffDays(d, today()) > 0 && pos < REGLES) return 'prevues';
  if (pos === 13) return 'ovulation';
  if (pos >= 9 && pos <= 14) return 'fertile';
  return null;
}
