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
import { abandonner, bloquerEcritures, ecrire, ecrituresBloquees, toutEcrit } from './ecritures';
import { fusionnerRegles } from '../domain/regles';
import { gap } from '../domain/periods';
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
  const { value } = await Preferences.get({ key: KEY });
  let old: (Partial<State> & { cycleStart?: string }) | null = null;
  try { old = value ? JSON.parse(value) : null; } catch { /* ancien état illisible : rien à reprendre */ }
  if (old) {
    delete old.cycleStart; // ancien cycle fictif : le début du cycle se déduit des règles notées
    await db.addEntries(old.entries ?? []);
    const { entries: _e, ...rest } = old; void _e;
    await persistSettings(rest);
  }
  // l'ancien état n'est effacé qu'une fois tout repris : en cas d'erreur, la reprise recommence au prochain lancement
  await db.setSetting('migrated', '1');
  await Preferences.remove({ key: KEY });
}

/** Règles notées deux fois à l'identique le même jour (ancien défaut) : identifiants en trop. */
function doublons(es: Entry[]): number[] {
  const vus = new Set<string>(); const trop: number[] = [];
  for (const e of es) {
    if (e.kind !== 'regles') continue;
    const cle = JSON.stringify([e.date, e.label, e.detail, e.flux ?? null]);
    if (vus.has(cle)) trop.push(e.id); else vus.add(cle);
  }
  return trop;
}

/**
 * Lit la base. Renvoie faux si elle ne s'ouvre pas ou ne se lit pas : dans ce cas l'application ne démarre pas « vide »
 * et aucune écriture n'est permise, pour ne jamais recouvrir des données qui existent encore.
 */
export async function loadState(): Promise<boolean> {
  try {
    await migrateLegacy();
    const db = await openDb();
    let entries = await db.listEntries();
    const trop = doublons(entries);
    if (trop.length) { await db.removeEntries(trop); entries = entries.filter((e) => !trop.includes(e.id)); }
    const next: Record<string, unknown> = { ...DEFAULTS, entries };
    for (const k of SETTINGS_KEYS) {
      const v = await db.getSetting(k);
      if (v !== null) try { next[k] = JSON.parse(v); } catch { console.error('Réglage illisible', k); }
    }
    bloquerEcritures(false);
    state = next as State;
    // ancien code d'essai (1234) sans empreinte enregistrée : il n'existe plus
    if (state.code && (await db.getSetting('pin')) === null) { state = { ...state, code: false }; await persistSettings({ code: false }); }
    return true;
  } catch (e) { console.error('Base illisible', e); bloquerEcritures(true); return false; }
}
export const getState = () => state;
/**
 * Remplace les données de ce téléphone par celles d'une sauvegarde (saisies et réglages connus seulement).
 * Tout est écrit en une seule transaction, avant de changer l'affichage. Renvoie faux si rien n'a pu être écrit.
 */
export async function restoreData(entries: Entry[], reglages: Record<string, unknown>): Promise<boolean> {
  if (!(await toutEcrit())) return false;
  const p = { ...reglages, onboarded: true } as Partial<State>;
  const st: Record<string, string> = {};
  for (const k of SETTINGS_KEYS) if (k in p && p[k] !== undefined) st[k] = JSON.stringify(p[k]);
  try { await (await openDb()).replaceAll(entries, st); } catch (e) { console.error('Restauration impossible', e); return false; }
  state = { ...state, ...p, entries };
  annulable = null;
  listeners.forEach((l) => l());
  return true;
}
export function setState(p: Partial<State>) {
  if (ecrituresBloquees()) return;
  const before = state.entries;
  state = { ...state, ...p };
  if (p.entries) {
    const gone = before.filter((e) => !p.entries!.some((n) => n.id === e.id)).map((e) => e.id);
    // nouvelles saisies, et saisies gardant le même identifiant mais dont le contenu a changé
    const avant = new Map(before.map((e) => [e.id, e]));
    const changed = p.entries.filter((n) => { const e = avant.get(n.id); return e !== n && (!e || JSON.stringify(e) !== JSON.stringify(n)); });
    if (gone.length || changed.length) ecrire(async () => { const db = await openDb(); await db.removeEntries(gone); await db.addEntries(changed); });
  }
  if (SETTINGS_KEYS.some((k) => k in p)) ecrire(() => persistSettings(p));
  listeners.forEach((l) => l());
}
/** Modifie une saisie existante. */
export function editEntry(id: number, patch: Partial<Omit<Entry, 'id'>>) {
  if (ecrituresBloquees()) return;
  state = { ...state, entries: state.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) };
  ecrire(async () => (await openDb()).updateEntry(id, patch));
  listeners.forEach((l) => l());
}
/** Supprime une saisie. */
export function removeEntry(id: number) { setState({ entries: state.entries.filter((e) => e.id !== id) }); }

/** « Supprimer » : efface vraiment la base, puis retour à l'introduction. */
export async function wipeState() {
  await abandonner();
  const db = await openDb();
  await db.wipe();
  forgetDb();
  await Preferences.clear();
  await removeExportFiles();
  await cancelAllNotifications();
  await changerIcone(false);
  state = { ...DEFAULTS };
  annulable = null;
  listeners.forEach((l) => l());
}

export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

let annulable: { ajoutees: number[]; remplacees: Entry[] } | null = null;
let lastId = 0;
/** Identifiant unique et croissant (jamais deux fois le même, même dans la même milliseconde). */
const nextId = () => (lastId = Math.max(lastId + 1, Date.now() * 1000));
/**
 * Ajoute des saisies ; la dernière série peut être annulée avec undoLast().
 * Règles : une seule saisie par jour. Noter de nouveau un jour complète la saisie existante au lieu d'en créer une deuxième.
 */
export function addEntries(es: Omit<Entry, 'id'>[]) {
  const jours = new Set(es.filter((e) => e.kind === 'regles').map((e) => e.date));
  const remplacees = state.entries.filter((e) => e.kind === 'regles' && jours.has(e.date));
  const made: Entry[] = [];
  for (const e of es) {
    const i = e.kind === 'regles' ? made.findIndex((x) => x.kind === 'regles' && x.date === e.date) : -1;
    if (i >= 0) { made[i] = { ...made[i], ...fusionnerRegles(made[i], e) }; continue; }
    const deja = e.kind === 'regles' ? remplacees.filter((x) => x.date === e.date).at(-1) : undefined;
    made.push({ ...e, ...(deja ? fusionnerRegles(deja, e) : {}), id: nextId() });
  }
  annulable = { ajoutees: made.map((e) => e.id), remplacees };
  setState({ entries: [...state.entries.filter((e) => !remplacees.includes(e)), ...made] });
}
/** Annule la dernière série : retire ce qui a été ajouté et remet ce qui avait été remplacé. */
export function undoLast() {
  if (!annulable) return;
  const { ajoutees, remplacees } = annulable;
  annulable = null;
  setState({ entries: [...state.entries.filter((e) => !ajoutees.includes(e.id)), ...remplacees] });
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
/** Semaine à afficher : celle choisie, sinon la semaine en cours. Null si aucune date n'est connue ou si le terme est largement dépassé : on n'invente pas de semaine. */
export function weekShown(s: State = state): number | null {
  if (s.semaineVue !== null) return Math.min(42, Math.max(4, s.semaineVue));
  const p = getPregnancy(s);
  return p && !p.overdue ? Math.max(4, p.weeks) : null;
}
/** Estimations du cycle d'après les règles notées et la date d'aujourd'hui. */
export function getAnalysis(s: State = state): Analysis {
  const ps = regles(s), t = iso(today());
  // durée réelle des règles : séries terminées, d'au moins 2 jours notés (un seul jour noté ne dit pas la durée)
  const durees = ps.filter((p) => gap(t, p.end) > 1).map((p) => gap(p.end, p.start) + 1).filter((n) => n >= 2);
  return analyse(ps.map((p) => p.start), t, durees);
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
