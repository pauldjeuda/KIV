// Situation de la personne : une seule porte pour toutes les prévisions (accueil, calendrier, rappels, rapport).
// Kiva ne prévoit pas de règles pendant une grossesse, après un accouchement ou une perte (jusqu'au retour des règles),
// ni sous une contraception qui arrête ou change les règles.
import type { Blocage } from './cycle';
import type { Contraception } from './contraception';
import { avecPause, hormonale } from './contraception';
import type { Enfant } from './enfants';
import { gap, plus } from './periods';
import { REGLES_AVANT_GROSSESSE, RETOUR_POSSIBLE, SUITES_NAISSANCE, SUITES_PERTE } from './seuils';

export type Issue = 'naissance' | 'perte' | 'autre';
/** Une grossesse terminée : ses dates, ses rendez-vous et ses questions restent dans son dossier. */
export type GrossessePassee = { lmp: string; fin: string; issue: Issue; bebes: number | null; rdv: { id: number; titre: string; date: string; fait: boolean }[]; questions: string[]; mesures?: { date: string; kg: number | null; sys: number | null; dia: number | null }[]; soins?: { date: string; type: 'tpi' | 'vat' }[] };

export type Etat = {
  mode: string; lmp: string | null; naissance: string | null; enfants: Enfant[]; perte: { date: string; type?: 'grossesse' | 'enfant' } | null;
  cycleDepuis: string | null; grossesses: GrossessePassee[]; contraception: Contraception | null;
};
export const enceinte = (s: Pick<Etat, 'mode' | 'lmp'>) => !!s.lmp || s.mode === 'grossesse';

/** Dernière fin de grossesse connue (naissance ou perte), ou null. */
export function derniereFin(s: Etat): { type: 'naissance' | 'perte'; date: string } | null {
  const l: { type: 'naissance' | 'perte'; date: string }[] = [
    ...[s.naissance, ...s.enfants.map((e) => e.naissance)].filter((d): d is string => !!d).map((date) => ({ type: 'naissance' as const, date })),
    ...s.grossesses.filter((g) => g.issue !== 'autre').map((g) => ({ type: g.issue as 'naissance' | 'perte', date: g.fin })),
    ...(s.perte && s.perte.type !== 'enfant' ? [{ type: 'perte' as const, date: s.perte.date }] : []),
  ];
  return l.sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
}
/** Les saignements notés avant cette date ne sont pas des règles (suites de l'accouchement ou de la perte). */
export function reglesDepuis(s: Etat): string | null {
  const f = derniereFin(s);
  const suites = f ? plus(f.date, f.type === 'naissance' ? SUITES_NAISSANCE : SUITES_PERTE) : null;
  return [s.cycleDepuis, suites].filter((x): x is string => !!x).sort().at(-1) ?? null;
}
/** Début de la période actuelle du cycle : rien d'avant ne sert aux prévisions, même confirmé. */
export function cycleDepuis(s: Etat): string | null {
  return [s.cycleDepuis, derniereFin(s)?.date].filter((x): x is string => !!x).sort().at(-1) ?? null;
}

/** Pourquoi ne rien prévoir ? null = les prévisions sont permises. */
export function blocage(s: Etat, reglesRevenues: boolean): Blocage | null {
  if (enceinte(s)) return 'grossesse';
  const f = derniereFin(s);
  if (f && !reglesRevenues) return f.type;
  if (hormonale(s.contraception) && !avecPause(s.contraception)) return 'hormones';
  return null;
}

/** Que peut être un saignement noté à cette date ? */
export type Saignement = 'regles' | 'grossesse' | 'suites-naissance' | 'suites-naissance-ou-regles' | 'perte' | 'perte-ou-regles';
export function typeSaignement(s: Etat, date: string, reglesRevenues: boolean): Saignement {
  if (enceinte(s) && (!s.lmp || gap(date, s.lmp) > REGLES_AVANT_GROSSESSE)) return 'grossesse';
  const f = derniereFin(s);
  if (!f || date < f.date || reglesRevenues) return 'regles';
  const j = gap(date, f.date);
  if (f.type === 'naissance') return j < RETOUR_POSSIBLE ? 'suites-naissance' : j < SUITES_NAISSANCE ? 'suites-naissance-ou-regles' : 'regles';
  return j < SUITES_PERTE ? 'perte' : j < SUITES_PERTE + 28 ? 'perte-ou-regles' : 'regles';
}
