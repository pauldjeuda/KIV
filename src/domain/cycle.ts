// Moteur de cycle : calculs purs. La date du jour est toujours passée en paramètre. Tout est une estimation.
import { gap, mediane, plus } from './periods';
import { ABSENCE, CYCLE_DEBUT, CYCLE_HABITUEL, CYCLE_MAX, REGLES_LONGUES } from './seuils';
import { hormonale, prochainePause, type Contraception } from './contraception';

export const DEFAULT_CYCLE = 28;
export const DEFAULT_PERIOD = 5;
export const LUTEAL = 14;
export const MIN_CYCLES_FOR_OVULATION = 3;
/** Au-delà de 10 jours de variation, aucune période fertile n'est affichée. */
export const MAX_SPREAD = 10;
export const MAX_PERIOD = 14;

/** Pourquoi Kiva ne prévoit pas de règles en ce moment. */
export type Blocage = 'grossesse' | 'naissance' | 'perte' | 'hormones';
/** « debut » : règles commencées il y a peu ; « transition » : cycles qui changent avec l'âge. */
export type Etape = 'debut' | 'installe' | 'transition';
export type Etat = 'avant' | 'attendues' | 'retard' | 'absence';

export type Analysis = {
  lastStart: string | null;
  /** Durées de cycle retenues (jusqu'à 120 jours, sans les mois oubliés), les 6 dernières. */
  cycles: number[];
  /** Écarts qui ressemblent à un mois non noté : ils ne servent pas aux calculs. */
  oublis: number[];
  cycleLength: number;
  /** true quand la durée vient de la valeur par défaut (28 jours). */
  isDefault: boolean;
  /** Durée des règles : médiane des 6 dernières séries terminées, sinon 5 jours. */
  periodLength: number;
  /** true quand la durée des règles vient de la valeur par défaut. */
  periodIsDefault: boolean;
  spread: number;
  /** Date la plus probable (au milieu de la fenêtre). */
  nextStart: string | null;
  /** Premier et dernier jour où les règles sont attendues. Le retard ne commence qu'après. */
  fenetre: [string, string] | null;
  etat: Etat | null;
  /** Fertilité : seulement avec 3 cycles et une variation de 10 jours au plus, ou après un test d'ovulation positif. */
  reliable: boolean;
  ovulation: string | null;
  fertile: [string, string] | null;
  /** true quand l'ovulation vient d'un test positif noté par la personne. */
  parTest: boolean;
  /** Jours avant la date la plus probable (négatif = passée). */
  daysUntilNext: number | null;
  /** Jours de retard, comptés après la fin de la fenêtre. */
  delayDays: number;
  /** Plus de 7 jours de retard : conseil neutre de consulter. */
  consultAdvice: boolean;
  /** Un écart proche du double de la durée habituelle : des règles ont peut-être été oubliées. */
  missingHint: boolean;
  /** Règles en ce moment : jour, et jours restants estimés. */
  enCours: { jour: number; restants: number } | null;
  /** Les règles en cours (ou qui viennent de finir) dépassent 8 jours. */
  longues: boolean;
  /** Raison pour laquelle rien n'est prévu, ou null. */
  bloque: Blocage | null;
};

export type Options = {
  etape?: Etape | null;
  contraception?: Contraception | null;
  bloque?: Blocage | null;
  /** dernier jour noté des dernières règles, et vrai si la personne a dit qu'elles sont finies */
  dernierJour?: string | null;
  finies?: boolean;
  /** date d'un test d'ovulation positif */
  testPositif?: string | null;
};

/** Cycles servant aux calculs : jusqu'à 120 jours, sans ceux qui ressemblent à un mois oublié (le double de l'habitude). */
export function cyclesUtiles(tous: number[]): { cycles: number[]; oublis: number[] } {
  const c = tous.filter((n) => n > 0 && n <= CYCLE_MAX).slice(-6);
  if (c.length < 2) return { cycles: c, oublis: [] };
  const bas = mediane([...c].sort((a, b) => a - b).slice(0, Math.ceil(c.length / 2)));
  // 2, 3 ou 4 fois l'habitude : un ou plusieurs mois n'ont sans doute pas été notés
  const oublis = c.filter((n) => n >= bas * 1.8 && Math.abs(n / bas - Math.round(n / bas)) <= 0.2);
  return { cycles: c.filter((n) => !oublis.includes(n)), oublis };
}

/** `starts` : premiers jours de règles (AAAA-MM-JJ), `today` : date du jour, `durees` : durées en jours des règles terminées. */
export function analyse(starts: string[], today: string, durees: number[] = [], o: Options = {}): Analysis {
  const per = durees.filter((n) => n >= 1 && n <= MAX_PERIOD).slice(-6);
  const periodLength = per.length ? mediane(per) : DEFAULT_PERIOD;
  const s = [...new Set(starts)].sort();
  const gaps = s.slice(1).map((d, i) => gap(d, s[i]));
  const { cycles, oublis } = cyclesUtiles(gaps);
  const isDefault = cycles.length === 0;
  const cycleLength = isDefault ? DEFAULT_CYCLE : mediane(cycles);
  const lo = Math.min(...cycles), hi = Math.max(...cycles);
  const spread = isDefault ? 0 : hi - lo;
  const lastStart = s.length ? s[s.length - 1] : null;
  const jour = lastStart ? gap(today, lastStart) + 1 : null;

  // règles en cours : le dernier jour noté est aujourd'hui ou hier, ou la durée habituelle n'est pas encore passée
  const dernier = o.dernierJour && lastStart && o.dernierJour >= lastStart ? o.dernierJour : lastStart;
  const noteJours = lastStart && dernier ? gap(dernier, lastStart) + 1 : 0;
  const suivi = !!dernier && gap(today, dernier) <= 1 && noteJours > 1;
  const enCours = !o.finies && jour !== null && jour >= 1 && (jour <= periodLength || suivi) ? { jour, restants: Math.max(0, periodLength - jour) } : null;
  const longues = !!dernier && noteJours > REGLES_LONGUES && gap(today, dernier) <= 7;

  const base = { lastStart, cycles, oublis, cycleLength, isDefault, periodLength, periodIsDefault: !per.length, spread, enCours, longues };
  const rien = { nextStart: null, fenetre: null, etat: null, reliable: false, ovulation: null, fertile: null, parTest: false, daysUntilNext: null, delayDays: 0, consultAdvice: false, missingHint: false } as const;

  if (o.bloque) return { ...base, ...rien, bloque: o.bloque };
  if (hormonale(o.contraception)) {
    const pause = prochainePause(o.contraception!, today);
    if (!pause) return { ...base, ...rien, bloque: 'hormones' };
    // plaquette : les saignements viennent pendant la pause ; jamais de « retard » ni de fertilité
    const nextStart = plus(pause[0], 2);
    return { ...base, ...rien, nextStart, fenetre: pause, etat: today >= pause[0] ? 'attendues' : 'avant', daysUntilNext: gap(nextStart, today), bloque: null };
  }
  if (!lastStart || jour === null) return { ...base, ...rien, bloque: null };

  const [defLo, defHi] = o.etape === 'debut' ? CYCLE_DEBUT : CYCLE_HABITUEL;
  const [min, max] = isDefault ? [defLo, defHi]
    : cycles.length === 1 ? [Math.min(cycles[0] - 4, o.etape === 'debut' ? defLo : Infinity), Math.max(cycles[0] + 4, o.etape === 'debut' ? defHi : 0)]
    : [Math.min(lo, cycleLength - 2), Math.max(hi, cycleLength + 2)];
  let fenetre: [string, string] = [plus(lastStart, min), plus(lastStart, max)];
  let nextStart = plus(lastStart, cycleLength);
  // les premières années et à l'approche de la ménopause, l'ovulation est trop variable pour être affichée
  let reliable = cycles.length >= MIN_CYCLES_FOR_OVULATION && max - min <= MAX_SPREAD && o.etape !== 'debut' && o.etape !== 'transition';
  let ovulation = reliable ? plus(nextStart, -LUTEAL) : null;
  let fertile: [string, string] | null = reliable ? [plus(fenetre[0], -19), plus(fenetre[1], -13)] : null;
  // un test positif de ce cycle remplace l'estimation : ovulation probable le lendemain
  const parTest = !!o.testPositif && o.testPositif >= lastStart && o.testPositif <= today;
  if (parTest) {
    ovulation = plus(o.testPositif!, 1); fertile = [plus(ovulation, -5), plus(ovulation, 1)];
    nextStart = plus(ovulation, LUTEAL); fenetre = [plus(ovulation, 10), plus(ovulation, 17)]; reliable = true;
  }
  const passee = today > fenetre[1];
  const etat: Etat = jour > ABSENCE && passee ? 'absence' : passee ? 'retard' : today >= fenetre[0] ? 'attendues' : 'avant';
  const delayDays = etat === 'retard' ? gap(today, fenetre[1]) : 0;
  const depuis = gap(today, lastStart);
  const missingHint = oublis.includes(gaps[gaps.length - 1]) || (passee && depuis >= cycleLength * 1.8 && depuis <= cycleLength * 2.2);
  return { ...base, nextStart, fenetre, etat, reliable, ovulation, fertile, parTest, daysUntilNext: gap(nextStart, today), delayDays, consultAdvice: delayDays > 7, missingHint, bloque: null };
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
  if (!a.nextStart || !a.fenetre || a.etat === 'retard' || a.etat === 'absence') return null;
  if (on === a.ovulation) return 'ovulation';
  if (a.fertile && on >= a.fertile[0] && on <= a.fertile[1]) return 'fertile';
  // de la première date possible jusqu'à la fin estimée des règles si elles commencent à la date la plus probable
  const fin = [plus(a.nextStart, a.periodLength - 1), a.fenetre[1]].sort()[1];
  if (on > today && on >= a.fenetre[0] && on <= fin) return 'prevues';
  return null;
}

export type Phase = { nom: string; texte: string };
export function phaseOf(a: Analysis, day: number): Phase {
  if (a.enCours || day <= a.periodLength) return { nom: 'Phase menstruelle', texte: 'Reposez-vous si besoin, hydratez-vous.' };
  if (!a.reliable || !a.ovulation || !a.lastStart) return { nom: 'Votre cycle', texte: 'Les dates sont des estimations. Notez vos règles pour les affiner.' };
  const ov = gap(a.ovulation, a.lastStart) + 1;
  if (day < ov - 1) return { nom: 'Phase folliculaire', texte: 'L’énergie remonte souvent en douceur.' };
  if (day <= ov + 1) return { nom: 'Ovulation estimée', texte: 'Période la plus fertile du cycle.' };
  return { nom: 'Phase lutéale', texte: 'Un peu de fatigue est fréquente. Écoutez votre corps.' };
}
