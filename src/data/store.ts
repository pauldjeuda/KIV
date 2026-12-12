// Choix de l'utilisatrice, gardés avec @capacitor/preferences (cache en mémoire pour un accès immédiat).
import { Preferences } from '@capacitor/preferences';
import { isoAgo } from './dates';

export type Mode = 'cycle' | 'grossesse' | 'naissance';
export type Entry = { id: number; date: string; kind: 'regles' | 'symptomes' | 'humeur' | 'note'; label: string; detail: string };
export type State = {
  mode: Mode;
  semaine: number;
  onboarded: boolean;
  entries: Entry[];
  rappels: Record<string, boolean>;
  code: boolean;
  cycleStart: string | null;
  objectif: string;
};

const KEY = 'kiva.state';
export const DEFAULTS: State = { mode: 'cycle', semaine: 22, onboarded: false, entries: [], rappels: {}, code: false, cycleStart: isoAgo(20), objectif: 'cycle' };
let state: State = { ...DEFAULTS };
const listeners = new Set<() => void>();

export async function loadState() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) state = { ...DEFAULTS, ...JSON.parse(value) };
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
  state = { ...DEFAULTS, cycleStart: null, entries: [] };
  await Preferences.remove({ key: KEY });
  listeners.forEach((l) => l());
}

/** Remet les données d'exemple. */
export async function resetState() {
  state = { ...DEFAULTS, cycleStart: isoAgo(20) };
  await Preferences.remove({ key: KEY });
  listeners.forEach((l) => l());
}
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

let lastBatch: number[] = [];
/** Ajoute des saisies ; la dernière série peut être annulée avec undoLast(). */
export function addEntries(es: Omit<Entry, 'id'>[], cycleStart?: string) {
  const base = Date.now();
  const made = es.map((e, i) => ({ ...e, id: base + i }));
  lastBatch = made.map((e) => e.id);
  setState({ entries: [...state.entries, ...made], ...(cycleStart ? { cycleStart } : {}) });
}
export function undoLast() {
  setState({ entries: state.entries.filter((e) => !lastBatch.includes(e.id)) });
  lastBatch = [];
}
