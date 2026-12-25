// Rapport pour le médecin : contenu calculé à partir des données de l'application. Estimations, aucun diagnostic.
import type { Analysis } from './cycle';
import type { Period } from './periods';
import { gap } from './periods';

export type ReportInput = { today: string; analysis: Analysis; periods: Period[]; symptoms: { date: string; detail: string }[]; moods: { date: string; detail: string }[]; pregnancyWeek: number | null; /** saignements qui ne sont pas des règles */ bleedings?: { date: string; detail: string }[]; contraception?: string | null;
  /** suivi de la mère : poids et tension, mouvements du bébé, doses préventives, températures */
  mesures?: { date: string; kg: number | null; sys: number | null; dia: number | null }[]; mouvements?: { date: string; etat: 'habituel' | 'moins' }[]; soins?: { date: string; type: 'tpi' | 'vat' }[]; temperatures?: { date: string; detail: string }[] };
export type ReportSection = { titre: string; lignes: string[] };

const fr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export function buildReport(r: ReportInput): { titre: string; sections: ReportSection[] } {
  const a = r.analysis;
  const cycles: ReportSection = { titre: 'Cycle', lignes: [] };
  if (!a.lastStart) cycles.lignes.push('Aucune règle notée.');
  else {
    cycles.lignes.push(`Dernières règles : ${fr(a.lastStart)}`);
    cycles.lignes.push(a.isDefault ? 'Durée du cycle : pas assez de données (28 jours supposés).' : `Durée du cycle (médiane des ${a.cycles.length} derniers) : ${a.cycleLength} jours${a.spread ? `, variation de ${a.spread} jours` : ''}`);
    if (a.etat === 'absence') cycles.lignes.push('Plus de 90 jours sans règles notées.');
    if (a.delayDays > 0) cycles.lignes.push(`Retard estimé : ${a.delayDays} jour${a.delayDays > 1 ? 's' : ''}`);
    if (a.missingHint) cycles.lignes.push('Un écart long entre deux règles : des règles ont peut-être été oubliées.');
  }
  const per: ReportSection = { titre: 'Règles notées (6 dernières)', lignes: r.periods.slice(-6).reverse().map((p) => `${fr(p.start)} : ${gap(p.end, p.start) + 1} jour${gap(p.end, p.start) > 0 ? 's' : ''}`) };
  if (!per.lignes.length) per.lignes.push('Aucune.');
  const sym: ReportSection = { titre: 'Symptômes récents (10 derniers)', lignes: r.symptoms.slice(-10).reverse().map((s) => `${fr(s.date)} : ${s.detail}`) };
  if (!sym.lignes.length) sym.lignes.push('Aucun.');
  const mood: ReportSection = { titre: 'Humeur récente (10 dernières)', lignes: r.moods.slice(-10).reverse().map((s) => `${fr(s.date)} : ${s.detail}`) };
  if (!mood.lignes.length) mood.lignes.push('Aucune.');
  if (r.contraception) cycles.lignes.push(`Contraception : ${r.contraception}`);
  const sections = [cycles, per, ...(r.bleedings?.length ? [{ titre: 'Autres saignements (10 derniers)', lignes: r.bleedings.slice(-10).reverse().map((s) => `${fr(s.date)} : ${s.detail}`) }] : []), sym, mood];
  if (r.pregnancyWeek !== null) sections.splice(1, 0, { titre: 'Grossesse', lignes: [`Environ ${r.pregnancyWeek} semaines d’aménorrhée (estimation).`] });
  const suivi: string[] = [];
  const tri = <T extends { date: string }>(l: T[] | undefined, n: number) => [...(l ?? [])].sort((x, y) => y.date.localeCompare(x.date)).slice(0, n);
  for (const m of tri(r.mesures?.filter((x) => x.sys !== null), 10)) suivi.push(`${fr(m.date)} : tension ${m.sys}/${m.dia}`);
  for (const m of tri(r.mesures?.filter((x) => x.kg !== null), 10)) suivi.push(`${fr(m.date)} : poids ${String(m.kg).replace('.', ',')} kg`);
  for (const m of tri(r.mouvements?.filter((x) => x.etat === 'moins'), 10)) suivi.push(`${fr(m.date)} : bébé qui bouge moins que d’habitude`);
  for (const s of tri(r.soins, 10)) suivi.push(`${fr(s.date)} : ${s.type === 'tpi' ? 'dose contre le paludisme' : 'vaccin contre le tétanos'}`);
  if (suivi.length) sections.push({ titre: 'Suivi de la mère', lignes: suivi });
  if (r.temperatures?.length) sections.push({ titre: 'Températures (10 dernières)', lignes: tri(r.temperatures, 10).map((x) => `${fr(x.date)} : ${x.detail}`) });
  sections.push({ titre: 'À savoir', lignes: ['Document établi par l’utilisatrice avec l’application Kiva. Les dates sont des estimations. Ce document ne pose aucun diagnostic.', `Établi le ${fr(r.today)}.`] });
  return { titre: 'Rapport pour mon médecin', sections };
}
