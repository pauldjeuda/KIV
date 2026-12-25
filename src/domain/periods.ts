// Calculs purs sur les règles notées. Aucune lecture de la date du jour ni de la base : tout est passé en paramètre.
import { ECART_A_CONFIRMER, ECART_ENTRE } from './seuils';

export type Flux = 'traces' | 'leger' | 'moyen' | 'abondant';
/** `flux` absent : la personne ne l'a pas précisé (on ne devine pas). */
export type FluxDay = { date: string; flux: Flux; precise?: boolean };
export type Period = { start: string; end: string; days: FluxDay[] };
/** Ce qu'est un saignement : un début de règles, un saignement entre deux règles, ou une question à poser. */
export type Nature = 'regles' | 'entre' | 'a-confirmer';
export type Classe = Period & { nature: Nature; /** jours depuis le début des règles précédentes */ ecart: number | null };

const MS = 86400000;
export const toDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const toIso = (d: Date) => d.toISOString().slice(0, 10);
export const gap = (a: string, b: string) => Math.round((toDate(a).getTime() - toDate(b).getTime()) / MS);
export const plus = (s: string, n: number) => toIso(new Date(toDate(s).getTime() + n * MS));
export const mediane = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y); const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

/** Écart maximal (en jours) entre deux jours de flux d'une même période. */
export const MAX_GAP = 3;

/**
 * Regroupe les jours de flux en périodes : jours séparés de 3 jours ou moins.
 * Un groupe fait seulement de « traces » n'est pas une période. Le début est le premier jour au-delà des traces.
 */
export function periods(days: FluxDay[]): Period[] {
  const byDate = new Map<string, FluxDay>();
  for (const d of days) { const o = byDate.get(d.date); if (!o || rank(d.flux) > rank(o.flux)) byDate.set(d.date, d); }
  const sorted = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const groups: FluxDay[][] = [];
  for (const d of sorted) {
    const g = groups[groups.length - 1];
    if (g && gap(d.date, g[g.length - 1].date) <= MAX_GAP) g.push(d); else groups.push([d]);
  }
  const out: Period[] = [];
  for (const g of groups) {
    const first = g.find((d) => d.flux !== 'traces');
    if (!first) continue;
    out.push({ start: first.date, end: g[g.length - 1].date, days: g });
  }
  return out;
}
const rank = (f: Flux) => ['traces', 'leger', 'moyen', 'abondant'].indexOf(f);

/**
 * Chaque saignement est-il un début de règles ? `reponses` : ce que la personne a confirmé, par date.
 * - moins de 15 jours après les dernières règles : saignement entre les règles (ou règles avec une pause) ;
 * - écart court, ou saignement léger et bref bien avant la date habituelle : on pose la question ;
 * - sinon : début de règles.
 */
export function classer(ps: Period[], reponses: Record<string, Nature> = {}): Classe[] {
  let dernier: Period | null = null;
  const cycles: number[] = [];
  return ps.map((p) => {
    const ecart: number | null = dernier ? gap(p.start, dernier.start) : null;
    const habituel = cycles.length ? mediane(cycles.slice(-6)) : 28;
    // « léger » seulement si la personne l'a dit : sans précision, on ne suppose rien
    const leger = p.days.length <= 2 && p.days.every((d) => d.precise !== false && (d.flux === 'leger' || d.flux === 'traces'));
    const dit = p.days.map((d) => reponses[d.date]).find(Boolean);
    const nature: Nature = dit ?? (ecart === null ? 'regles' : ecart < ECART_ENTRE ? 'entre'
      : (ecart < ECART_A_CONFIRMER || leger) && ecart < habituel - 7 ? 'a-confirmer' : 'regles');
    if (nature === 'regles') { if (ecart !== null) cycles.push(ecart); dernier = p; }
    return { ...p, nature, ecart };
  });
}
