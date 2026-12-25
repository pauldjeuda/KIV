// Une saisie demande-t-elle une réponse tout de suite ? Calcul pur. SEUILS NON VALIDÉS (src/domain/seuils.ts). Aucun diagnostic.
// Repères : OMS, signes de danger pendant la grossesse et après l'accouchement (maux de tête forts, vue trouble, fièvre, douleur au ventre).
import type { Entry } from '../data/db/types';
import { moralAlert, type MoodLog } from './baby';
import { DOULEUR_FORTE, DOULEUR_FORTE_SUIVIE, FIEVRE, TENSION_HAUTE, TENSION_TRES_HAUTE } from './seuils';

/** « question » : il manque une information, on la demande. */
export type Alerte = 'tete' | 'question-tete' | 'ventre' | 'fievre' | 'douleur' | 'tension' | 'eaux' | 'trop-tot' | 'travail' | 'question-ventre' | 'question-vomi' | 'jour' | null;
/** Signes propres à la grossesse et à ses suites, ajoutés dans l'écran Symptômes. */
export const SIGNES_ENCEINTE = ['Vomissements', 'Vue trouble', 'Visage ou mains gonflés', 'Contractions', 'Perte de liquide', 'Brûlures en urinant', 'Vertiges'];
export const SIGNES_SUITES = ['Vue trouble', 'Visage ou mains gonflés', 'Pertes qui sentent mauvais', 'Brûlures en urinant', 'Vertiges'];
/** `suivie` : enceinte, ou dans les semaines qui suivent un accouchement ou une perte. */
export function alerteSymptomes(noms: string[], douleur: number | null, suivie: boolean, enceinte = false, semaine: number | null = null): Alerte {
  const d = douleur ?? 0, a = (n: string) => noms.includes(n);
  // du plus urgent au moins urgent : une seule réponse à la fois
  if (suivie && a('Perte de liquide')) return 'eaux';
  if (suivie && (a('Vue trouble') || a('Visage ou mains gonflés'))) return 'tension';
  if (suivie && noms.includes('Maux de tête')) return d >= DOULEUR_FORTE_SUIVIE ? 'tete' : 'question-tete';
  if (suivie && noms.includes('Crampes') && d >= DOULEUR_FORTE_SUIVIE) return 'ventre';
  if (enceinte && a('Contractions')) return semaine !== null && semaine < 37 ? 'trop-tot' : 'travail';
  if (enceinte && a('Crampes')) return 'question-ventre';
  if (enceinte && a('Vomissements')) return 'question-vomi';
  if (suivie && (a('Brûlures en urinant') || a('Pertes qui sentent mauvais'))) return 'jour';
  return d >= DOULEUR_FORTE ? 'douleur' : null;
}
export const alerteTemperature = (n: number, suivie: boolean): Alerte => (n >= FIEVRE && suivie ? 'fievre' : null);

/** Tension notée : « tres-haute » demande une prise en charge immédiate, « haute » un avis le jour même. */
export function niveauTension(sys: number, dia: number): 'tres-haute' | 'haute' | null {
  if (sys >= TENSION_TRES_HAUTE[0] || dia >= TENSION_TRES_HAUTE[1]) return 'tres-haute';
  return sys >= TENSION_HAUTE[0] || dia >= TENSION_HAUTE[1] ? 'haute' : null;
}
/** « 12/8 », « 120/80 », « 12,5 / 8 » : en mmHg, ou null si ce n'est pas lisible. */
export function lireTension(t: string): [number, number] | null {
  const n = (t.replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (n.length !== 2) return null;
  const [s, d] = n.map((x) => Math.round(x < 30 ? x * 10 : x));
  return s >= 70 && s <= 260 && d >= 40 && d <= 160 && s > d ? [s, d] : null;
}
/** Plusieurs jours difficiles de suite, dans l'écran Humeur ou dans l'écran Moral : on propose de l'aide. */
export function joursDifficiles(entries: Entry[], moral: MoodLog[], today: string): boolean {
  const h: MoodLog[] = entries.filter((e) => e.kind === 'humeur').map((e) => ({ date: e.date, mood: /^(Triste|Anxieuse)/.test(e.detail) ? 'triste' : 'sereine' }));
  const parJour = new Map<string, MoodLog>(); for (const l of [...moral, ...h]) parJour.set(l.date, l);
  return moralAlert([...parJour.values()], today);
}
