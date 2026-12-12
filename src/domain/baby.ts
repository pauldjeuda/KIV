// Après la naissance : jours, journal du bébé, humeur. Calculs purs (la date du jour est un paramètre).
import { gap } from './periods';

export type LogKind = 'tetee' | 'couche' | 'sommeil';
/** `at` = date et heure locales AAAA-MM-JJTHH:mm ; `min` = durée en minutes (sommeil) */
export type BabyLog = { id: number; kind: LogKind; at: string; note?: string; min?: number };
export type Mood = 'sereine' | 'fatiguee' | 'triste' | 'inquiete';
export type MoodLog = { date: string; mood: Mood };

/** Jour de vie : le jour de la naissance est le jour 1. */
export const dayOfLife = (birth: string, today: string) => gap(today, birth) + 1;

export function summary(log: BabyLog[], today: string) {
  const d = log.filter((l) => l.at.slice(0, 10) === today);
  return { tetees: d.filter((l) => l.kind === 'tetee').length, couches: d.filter((l) => l.kind === 'couche').length, sommeilMin: d.filter((l) => l.kind === 'sommeil').reduce((n, l) => n + (l.min ?? 0), 0) };
}
export const fmtDuration = (min: number) => { const h = Math.floor(min / 60), m = min % 60; return h ? (m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`) : `${m} min`; };

const toMs = (at: string) => { const [d, t] = at.split('T'); const [y, mo, da] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number); return new Date(y, mo - 1, da, h, mi).getTime(); };
/** « il y a 2 h », « il y a 15 min », « à l'instant », « hier », « il y a 3 jours » */
export function ago(at: string, now: string): string {
  const m = Math.round((toMs(now) - toMs(at)) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  if (m < 24 * 60) return `il y a ${Math.floor(m / 60)} h`;
  const d = gap(now.slice(0, 10), at.slice(0, 10));
  return d === 1 ? 'hier' : `il y a ${d} jours`;
}
export const lastOf = (log: BabyLog[], kind: LogKind) => [...log].filter((l) => l.kind === kind).sort((a, b) => b.at.localeCompare(a.at))[0];

/** Des réponses tristes ou inquiètes qui se répètent : les 3 dernières notées (sur 14 jours) le sont toutes. */
export function moralAlert(log: MoodLog[], today: string): boolean {
  const last = log.filter((l) => gap(today, l.date) <= 14).sort((a, b) => a.date.localeCompare(b.date)).slice(-3);
  return last.length === 3 && last.every((l) => l.mood === 'triste' || l.mood === 'inquiete');
}
