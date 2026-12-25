// Ce que le calendrier montre selon le moment de vie : semaines et terme, rendez-vous, vaccins et visites. Calcul pur, dates estimées.
import { CALENDRIER, dateGroupe, statutGroupe, type Visite } from './carnet';
import { gap, plus } from './periods';

export type TypeRepere = 'terme' | 'rdv' | 'vaccin' | 'visite' | 'semaine';
export type Repere = { type: TypeRepere; texte: string };
type Vie = { lmp: string | null; termeSource: string | null; naissance: string | null; vaccins: Record<string, string>; visites: Visite[]; rdv: { titre: string; date: string; fait: boolean }[]; contraception: { prochain?: string | null } | null; masquerBebe: boolean };
const TERME = 280;

/** Semaine d'aménorrhée d'un jour donné, pendant la grossesse suivie. */
export function semaineDe(s: { lmp: string | null }, jour: string): number | null {
  if (!s.lmp) return null;
  const d = gap(jour, s.lmp);
  return d >= 0 && d <= 42 * 7 ? Math.floor(d / 7) : null;
}
/** Le repère le plus important du jour vient en premier : il donne la couleur. */
export function reperesVie(s: Vie, today: string): Map<string, Repere[]> {
  const m = new Map<string, Repere[]>();
  const add = (date: string, type: TypeRepere, texte: string) => m.set(date, [...(m.get(date) ?? []), { type, texte }]);
  if (s.lmp) add(plus(s.lmp, TERME), 'terme', s.termeSource === 'soignant' || s.termeSource === 'echographie' ? 'Terme prévu' : 'Terme estimé');
  for (const r of s.rdv) add(r.date, 'rdv', r.titre);
  if (s.contraception?.prochain) add(s.contraception.prochain, 'rdv', 'Contraception à renouveler');
  if (s.naissance && !s.masquerBebe) {
    for (const g of CALENDRIER) if (!['fait', 'selon'].includes(statutGroupe(s.naissance, g, s.vaccins, today))) add(dateGroupe(s.naissance, g), 'vaccin', `Vaccins : ${g.titre.toLowerCase()}`);
    for (const v of s.visites) add(v.date, 'visite', v.motif);
  }
  if (s.lmp) for (let w = 4; w <= 40; w++) { const d = plus(s.lmp, w * 7); if (d >= plus(today, -90)) add(d, 'semaine', `Début de la semaine ${w}`); }
  return m;
}
/** Les prochaines dates utiles (sans les débuts de semaine). */
export function aVenir(m: Map<string, Repere[]>, today: string, n = 4): { date: string; texte: string }[] {
  return [...m].filter(([d]) => d >= today).sort(([a], [b]) => a.localeCompare(b)).flatMap(([date, l]) => l.filter((x) => x.type !== 'semaine').map((x) => ({ date, texte: x.texte }))).slice(0, n);
}
