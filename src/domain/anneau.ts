// L'anneau de l'accueil : quatre arcs dont la longueur suit le cycle de la personne, et un point au jour d'aujourd'hui. Calcul pur.
import type { Analysis } from './cycle';
import { cycleDayOf } from './cycle';
import { gap } from './periods';

export type Arc = { nom: 'regles' | 'avant' | 'fertile' | 'apres'; de: number; a: number };
export type Anneau = { arcs: Arc[]; /** angle du point, en degrés depuis le haut ; null sans prévision */ point: number | null };
/** Jours du cycle -> degrés. Sans jours fertiles fiables, le reste du cycle est un seul arc : Kiva n'en invente pas. */
export function anneauDe(an: Analysis, today: string): Anneau {
  const d = cycleDayOf(an, today);
  if (an.bloque || !an.fenetre || !an.lastStart || !d) return { arcs: [], point: null };
  // en retard, le cycle continue : l'anneau s'allonge avec lui
  const L = Math.max(an.cycleLength, d), deg = (j: number) => (j / L) * 360;
  const P = Math.min(Math.max(an.periodLength, an.enCours?.jour ?? 0), L - 1);
  const jour = (x: string) => Math.min(L, Math.max(P, gap(x, an.lastStart!)));
  const f = an.fertile ? [jour(an.fertile[0]), Math.min(L, jour(an.fertile[1]) + 1)] : null;
  const arcs: Arc[] = [{ nom: 'regles', de: 0, a: deg(P) }];
  if (f && f[1] > f[0]) arcs.push({ nom: 'avant', de: deg(P), a: deg(f[0]) }, { nom: 'fertile', de: deg(f[0]), a: deg(f[1]) }, { nom: 'apres', de: deg(f[1]), a: 360 });
  else arcs.push({ nom: 'apres', de: deg(P), a: 360 });
  return { arcs: arcs.filter((x) => x.a - x.de > 1), point: deg(d - 0.5) };
}
export const R = 82, CX = 110, CY = 104;
const r1 = (n: number) => Math.round(n * 10) / 10;
export const pos = (deg: number): [number, number] => { const a = ((deg - 90) * Math.PI) / 180; return [r1(CX + R * Math.cos(a)), r1(CY + R * Math.sin(a))]; };
/** Tracé SVG d'un arc, avec une petite marge pour que les bouts ronds ne se touchent pas. */
export function trace(x: { de: number; a: number }): string {
  const m = Math.min(8, (x.a - x.de) / 2 - 0.1), [de, a] = [x.de + m, x.a - m];
  const [x1, y1] = pos(de), [x2, y2] = pos(a);
  return `M${x1} ${y1}A${R} ${R} 0 ${a - de > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}
