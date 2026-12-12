// Calculs purs sur les règles notées. Aucune lecture de la date du jour ni de la base : tout est passé en paramètre.
export type Flux = 'traces' | 'leger' | 'moyen' | 'abondant';
export type FluxDay = { date: string; flux: Flux };
export type Period = { start: string; end: string; days: FluxDay[] };

const MS = 86400000;
export const toDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const toIso = (d: Date) => d.toISOString().slice(0, 10);
export const gap = (a: string, b: string) => Math.round((toDate(a).getTime() - toDate(b).getTime()) / MS);
export const plus = (s: string, n: number) => toIso(new Date(toDate(s).getTime() + n * MS));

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
