// Données de l'utilisatrice : base SQLite chiffrée (src/data/db), avec un cache en mémoire pour un accès immédiat.
import { changerIcone } from './icone';
import { Preferences } from '@capacitor/preferences';
import { periods, type Flux } from '../domain/periods';
import { analyse, type Analysis } from '../domain/cycle';
import { iso, today } from './dates';
import { pregnancy, type Pregnancy } from '../domain/pregnancy';
import type { BabyLog, MoodLog } from '../domain/baby';
import type { Mesure, Visite } from '../domain/carnet';
import { removeExportFiles } from './exporter';
import { cancelAllNotifications } from './notifs';
import { openDb, forgetDb, type Entry as DbEntry } from './db';

export type Contact = { id: number; nom: string; tel: string };
export type Rdv = { id: number; titre: string; date: string; fait: boolean };
export type Mode = 'cycle' | 'grossesse' | 'naissance';
export type Entry = DbEntry;
export type State = {
  mode: Mode;
  /** premier jour des dernières règles (grossesse) */
  lmp: string | null;
  /** semaine regardée dans « Semaine après semaine » (null = la semaine en cours) */
  semaineVue: number | null;
  valise: string[];
  rdv: Rdv[];
  questions: string[];
  /** date de naissance du bébé */
  naissance: string | null;
  bebeLog: BabyLog[];
  /** carnet du bébé : vaccin -> date où il a été fait ; mesures de poids et de taille ; visites */
  vaccins: Record<string, string>;
  mesures: Mesure[];
  visites: Visite[];
  moral: MoodLog[];
  /** texte privé « Votre ressenti » */
  ressenti: string;
  perte: { date: string } | null;
  /** « Ne plus voir d'images ni de conseils sur le bébé » */
  masquerBebe: boolean;
  /** les règles notées avant cette date ne servent plus aux prévisions (fin de grossesse) */
  cycleDepuis: string | null;
  /** ouvrir le parcours « perte » au prochain accueil (choix « Après une perte ») */
  ouvrirPerte: boolean;
  contacts: Contact[];
  /** numéro de la sage-femme, saisi par la personne (« Parler à une sage-femme ») */
  sageFemme: string;
  prenom: string;
  /** « Suivre l'activité sexuelle » : désactivé par défaut */
  intimite: boolean;
  empreinte: boolean;
  sauvegarde: boolean;
  sauvegardeLe: string | null;
  compte: { uid: string; email: string; nom: string; google: boolean; photo?: string; code?: boolean } | null;
  iconeDiscrete: boolean;
  onboarded: boolean;
  entries: Entry[];
  rappels: Record<string, boolean>;
  code: boolean;
  objectif: string;
  /** « Je ne m'en souviens pas » : le calendrier s'ouvre sans règles notées. */
  calendrierOuvert: boolean;
};

const KEY = 'kiva.state';
export const DEFAULTS: State = { mode: 'cycle', lmp: null, semaineVue: null, valise: [], rdv: [], questions: [], naissance: null, bebeLog: [], vaccins: {}, mesures: [], visites: [], moral: [], ressenti: '', perte: null, masquerBebe: false, cycleDepuis: null, ouvrirPerte: false, contacts: [], sageFemme: '', prenom: '', intimite: false, empreinte: false, sauvegarde: false, sauvegardeLe: null, compte: null, iconeDiscrete: false, onboarded: false, entries: [], rappels: {}, code: false, objectif: 'cycle', calendrierOuvert: false };
let state: State = { ...DEFAULTS };
const listeners = new Set<() => void>();

const SETTINGS_KEYS = ['mode', 'lmp', 'semaineVue', 'valise', 'rdv', 'questions', 'naissance', 'bebeLog', 'vaccins', 'mesures', 'visites', 'moral', 'ressenti', 'perte', 'masquerBebe', 'cycleDepuis', 'ouvrirPerte', 'contacts', 'sageFemme', 'prenom', 'intimite', 'empreinte', 'sauvegarde', 'sauvegardeLe', 'compte', 'iconeDiscrete', 'onboarded', 'rappels', 'code', 'objectif', 'calendrierOuvert'] as const;
type SettingsKey = (typeof SETTINGS_KEYS)[number];

async function persistSettings(p: Partial<State>) {
  const db = await openDb();
  for (const k of SETTINGS_KEYS) if (k in p) await db.setSetting(k, JSON.stringify(p[k as SettingsKey]));
}

/** Premier lancement après la mise à jour : reprend l'ancien état (Preferences), sans le faux cycle. */
async function migrateLegacy() {
  const db = await openDb();
  if ((await db.getSetting('migrated')) !== null) return;
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) {
      const old = JSON.parse(value) as Partial<State> & { cycleStart?: string };
      delete old.cycleStart; // ancien cycle fictif : le début du cycle se déduit des règles notées
      await db.addEntries(old.entries ?? []);
      const { entries: _e, ...rest } = old; void _e;
      await persistSettings(rest);
    }
    await Preferences.remove({ key: KEY });
  } catch { /* rien à reprendre */ }
  await db.setSetting('migrated', '1');
}

export async function loadState() {
  try {
    await migrateLegacy();
    const db = await openDb();
    const next: Record<string, unknown> = { ...DEFAULTS, entries: await db.listEntries() };
    for (const k of SETTINGS_KEYS) { const v = await db.getSetting(k); if (v !== null) next[k] = JSON.parse(v); }
    state = next as State;
    // ancien code d'essai (1234) sans empreinte enregistrée : il n'existe plus
    if (state.code && (await db.getSetting('pin')) === null) { state = { ...state, code: false }; await persistSettings({ code: false }); }
  } catch { /* démarre avec les valeurs par défaut */ }
}
export const getState = () => state;
/** Remplace les données de ce téléphone par celles d'une sauvegarde (saisies et réglages connus seulement). */
export function restoreData(entries: Entry[], reglages: Record<string, unknown>) {
  setState({ ...(reglages as Partial<State>), entries, onboarded: true });
}
export function setState(p: Partial<State>) {
  const before = state.entries;
  state = { ...state, ...p };
  if (p.entries) {
    const gone = before.filter((e) => !p.entries!.some((n) => n.id === e.id)).map((e) => e.id);
    const added = p.entries.filter((n) => !before.some((e) => e.id === n.id));
    void openDb().then(async (db) => { await db.removeEntries(gone); await db.addEntries(added); });
  }
  void persistSettings(p);
  listeners.forEach((l) => l());
}
/** Modifie une saisie existante. */
export function editEntry(id: number, patch: Partial<Omit<Entry, 'id'>>) {
  state = { ...state, entries: state.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) };
  void openDb().then((db) => db.updateEntry(id, patch));
  listeners.forEach((l) => l());
}
/** Supprime une saisie. */
export function removeEntry(id: number) { setState({ entries: state.entries.filter((e) => e.id !== id) }); }

/** « Supprimer » : efface vraiment la base, puis retour à l'introduction. */
export async function wipeState() {
  const db = await openDb();
  await db.wipe();
  forgetDb();
  await Preferences.clear();
  await removeExportFiles();
  await cancelAllNotifications();
  await changerIcone(false);
  state = { ...DEFAULTS };
  listeners.forEach((l) => l());
}

/** Remet les données d'exemple (page /demo seulement). */
export async function resetState() {
  await wipeState();
  const ex = exampleEntries();
  const db = await openDb();
  await db.addEntries(ex);
  state = { ...DEFAULTS, entries: ex };
  listeners.forEach((l) => l());
}
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

let lastBatch: number[] = [];
let lastId = 0;
/** Identifiant unique et croissant (jamais deux fois le même, même dans la même milliseconde). */
const nextId = () => (lastId = Math.max(lastId + 1, Date.now() * 1000));
/** Ajoute des saisies ; la dernière série peut être annulée avec undoLast(). */
export function addEntries(es: Omit<Entry, 'id'>[]) {
  const made = es.map((e) => ({ ...e, id: nextId() }));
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
/** Fin de grossesse (naissance ou perte) : les anciennes règles ne servent plus aux prévisions. */
export function endPregnancy(date: string) { setState({ lmp: null, semaineVue: null, valise: [], cycleDepuis: date }); }
/** Grossesse en cours d'après les dernières règles, ou null. */
export function getPregnancy(s: State = state): Pregnancy | null { return s.lmp ? pregnancy(s.lmp, iso(today())) : null; }
/** Semaine à afficher : celle choisie, sinon la semaine en cours (entre 4 et 42). */
export function weekShown(s: State = state): number {
  const p = getPregnancy(s);
  return Math.min(42, Math.max(4, s.semaineVue ?? p?.weeks ?? 8));
}
/** Estimations du cycle d'après les règles notées et la date d'aujourd'hui. */
export function getAnalysis(s: State = state): Analysis {
  return analyse(regles(s).map((p) => p.start), iso(today()));
}
const regles = (s: State) => periods(s.entries.filter((e) => e.kind === 'regles' && (!s.cycleDepuis || e.date >= s.cycleDepuis)).map((e) => ({ date: e.date, flux: fluxOf(e) })));
/** Avertit les écrans que la date a changé (retour dans l'app, minuit). */
export function refreshToday() { state = { ...state }; listeners.forEach((l) => l()); }
/** Saisies visibles : celles d'intimité n'apparaissent que si le suivi est activé. */
export const visibleEntries = (s: State = state) => s.entries.filter((e) => e.kind !== 'intimite' || s.intimite);
/** Premier jour des dernières règles notées, ou null s'il n'y en a aucune. */
export function lastPeriodStart(s: State = state): string | null {
  const ps = regles(s);
  return ps.length ? ps[ps.length - 1].start : null;
}
/** Données d'exemple (page /demo seulement) : deux dernières séries de règles. */
function exampleEntries(): Entry[] {
  const d = new Date(); const base = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const iso = (n: number) => { const x = new Date(base.getFullYear(), base.getMonth(), base.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const days = [48, 47, 46, 45, 44, 20, 19, 18, 17, 16];
  return days.map((n, i) => ({ id: i + 1, date: iso(n), kind: 'regles' as const, label: 'Règles', detail: 'Flux moyen', flux: 'moyen' as Flux }));
}
