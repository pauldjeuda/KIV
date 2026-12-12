// Choix de l'utilisatrice, gardés avec @capacitor/preferences (cache en mémoire pour un accès immédiat).
import { Preferences } from '@capacitor/preferences';

export type Mode = 'cycle' | 'grossesse' | 'naissance';
export type Entry = { id: number; date: string; kind: 'regles' | 'symptomes' | 'humeur'; label: string; detail: string };
export type State = {
  mode: Mode;
  semaine: number;
  onboarded: boolean;
  entries: Entry[];
  rappels: Record<string, boolean>;
  code: boolean;
};

const KEY = 'kiva.state';
export const DEFAULTS: State = { mode: 'cycle', semaine: 22, onboarded: false, entries: [], rappels: {}, code: false };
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
export async function resetState() {
  state = { ...DEFAULTS };
  await Preferences.remove({ key: KEY });
  listeners.forEach((l) => l());
}
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
