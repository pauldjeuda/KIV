// Choix de l'utilisatrice, gardés avec @capacitor/preferences (cache en mémoire pour un accès immédiat).
import { Preferences } from '@capacitor/preferences';
import { periods, type Flux } from '../domain/periods';

export type Mode = 'cycle' | 'grossesse' | 'naissance';
export type Entry = { id: number; date: string; kind: 'regles' | 'symptomes' | 'humeur' | 'note'; label: string; detail: string; flux?: Flux };
export type State = {
  mode: Mode;
  semaine: number;
  onboarded: boolean;
  entries: Entry[];
  rappels: Record<string, boolean>;
  code: boolean;
  objectif: string;
};

const KEY = 'kiva.state';
export const DEFAULTS: State = { mode: 'cycle', semaine: 22, onboarded: false, entries: [], rappels: {}, code: false, objectif: 'cycle' };
let state: State = { ...DEFAULTS };
const listeners = new Set<() => void>();

export async function loadState() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) {
      const saved = JSON.parse(value);
      delete saved.cycleStart; // ancien cycle fictif : le début du cycle se déduit désormais des règles notées
      state = { ...DEFAULTS, ...saved };
    }
  } catch { /* démarre avec les valeurs par défaut */ }
}
export const getState = () => state;
export function setState(p: Partial<State>) {
  state = { ...state, ...p };
  void Preferences.set({ key: KEY, value: JSON.stringify(state) });
  listeners.forEach((l) => l());
}
/** « Supprimer » : efface tout (calendrier vide, retour à l'introduction). */
export async function wipeState() {
  state = { ...DEFAULTS };
  await Preferences.remove({ key: KEY });
  listeners.forEach((l) => l());
}

/** Remet les données d'exemple. */
export async function resetState() {
  state = { ...DEFAULTS, entries: exampleEntries() };
  await Preferences.remove({ key: KEY });
  listeners.forEach((l) => l());
}
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

let lastBatch: number[] = [];
/** Ajoute des saisies ; la dernière série peut être annulée avec undoLast(). */
export function addEntries(es: Omit<Entry, 'id'>[]) {
  const base = Date.now();
  const made = es.map((e, i) => ({ ...e, id: base + i }));
  lastBatch = made.map((e) => e.id);
  setState({ entries: [...state.entries, ...made] });
}
export function undoLast() {
  setState({ entries: state.entries.filter((e) => !lastBatch.includes(e.id)) });
  lastBatch = [];
}

const FLUX_WORDS: Record<string, Flux> = { traces: 'traces', léger: 'leger', leger: 'leger', moyen: 'moyen', abondant: 'abondant' };
/** Flux d'une saisie de règles (anciennes saisies : lu dans le texte). */
export function fluxOf(e: Entry): Flux {
  if (e.flux) return e.flux;
  const m = /flux (\w+)/i.exec(e.detail);
  return (m && FLUX_WORDS[m[1].toLowerCase()]) || 'moyen';
}
/** Premier jour des dernières règles notées, ou null s'il n'y en a aucune. */
export function lastPeriodStart(s: State = state): string | null {
  const ps = periods(s.entries.filter((e) => e.kind === 'regles').map((e) => ({ date: e.date, flux: fluxOf(e) })));
  return ps.length ? ps[ps.length - 1].start : null;
}
/** Données d'exemple (page /demo seulement) : deux dernières séries de règles. */
function exampleEntries(): Entry[] {
  const d = new Date(); const base = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const iso = (n: number) => { const x = new Date(base.getFullYear(), base.getMonth(), base.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const days = [48, 47, 46, 45, 44, 20, 19, 18, 17, 16];
  return days.map((n, i) => ({ id: i + 1, date: iso(n), kind: 'regles' as const, label: 'Règles', detail: 'Flux moyen', flux: 'moyen' as Flux }));
}
