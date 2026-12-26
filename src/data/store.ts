// Données de l'utilisatrice : base SQLite chiffrée (src/data/db), avec un cache en mémoire pour un accès immédiat.
import { changerIcone } from './icone';
import { Preferences } from '@capacitor/preferences';
import { classer, gap, periods, plus, type Classe, type Flux, type Nature } from '../domain/periods';
import { analyse, type Analysis, type Etape } from '../domain/cycle';
import { hormonale, type Contraception } from '../domain/contraception';
import { ficheDe, FICHE_VIDE, type Enfant, type Fiche } from '../domain/enfants';
import { blocage, cycleDepuis, reglesDepuis, type GrossessePassee, type Issue } from '../domain/situation';
import type { Contexte } from '../domain/recos';
import { BACKUP_KEYS } from '../domain/backup';
import { iso, today } from './dates';
import { pregnancy, type Pregnancy, type SourceTerme } from '../domain/pregnancy';
import type { BabyLog, MoodLog } from '../domain/baby';
import type { Mesure, Visite } from '../domain/carnet';
import { effacerPannes } from './erreurs';
import { removeExportFiles } from './exporter';
import { cancelAllNotifications } from './notifs';
import { abandonner, bloquerEcritures, ecrire, ecrituresBloquees, toutEcrit } from './ecritures';
import { fusionnerRegles } from '../domain/regles';
import { openDb, forgetDb, type Entry as DbEntry } from './db';

export type Contact = { id: number; nom: string; tel: string };
export type Rdv = { id: number; titre: string; date: string; fait: boolean };
/** « conception » : la personne souhaite une grossesse (« Avoir un bébé »). */
export type Mode = 'cycle' | 'conception' | 'grossesse' | 'naissance';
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
  /** autres enfants suivis (la fiche affichée est dans naissance, vaccins, mesures, visites, bebeLog) */
  enfants: Enfant[];
  enfantId: number;
  enfantNom: string;
  /** terme prévu, si le bébé affiché est né avant 37 semaines */
  enfantTerme: string | null;
  /** seulement pour les repères de poids de l'OMS ; facultatif */
  enfantSexe: 'f' | 'g' | null;
  /** d'où vient le terme de la grossesse en cours, et jours ajoutés pour un cycle long ou court */
  termeSource: SourceTerme | null;
  termeDecalage: number;
  /** nombre de bébés attendus (null = non précisé) */
  bebes: number | null;
  grossesses: GrossessePassee[];
  contraception: Contraception | null;
  /** suivi de la mère : poids et tension, mouvements du bébé ressentis */
  mesuresMere: { id: number; date: string; kg: number | null; sys: number | null; dia: number | null }[];
  mouvements: { date: string; etat: 'habituel' | 'moins' }[];
  /** doses reçues pendant la grossesse (paludisme : traitement préventif ; tétanos) */
  soinsMere: { id: number; date: string; type: 'tpi' | 'vat' }[];
  /** contractions chronométrées : début et fin, en millisecondes */
  contractions: { d: number; f: number }[];
  /** maternité ou centre de santé choisi */
  lieu: { nom: string; tel: string } | null;
  /** dernier jour où une aide a été proposée après plusieurs jours difficiles */
  aideProposee: string | null;
  etape: Etape | null;
  allaitement: 'complet' | 'partiel' | 'non' | null;
  /** réponses à « était-ce le début de vos règles ? », par date */
  natures: Record<string, Nature>;
  /** début des règles -> dernier jour, quand la personne a dit qu'elles sont finies */
  finRegles: Record<string, string>;
  /** `imprecise` : la personne a préféré ne pas donner la date ; `type` : grossesse (par défaut) ou enfant déjà né */
  perte: { date: string; imprecise?: boolean; type?: 'grossesse' | 'enfant' } | null;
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
  /** heure choisie (HH:MM) des rappels de chaque jour */
  heures: Record<string, string>;
  /** accord pour les annonces générales envoyées par Firebase ; et identifiant encore à effacer chez Google */
  nouvelles: boolean;
  nouvellesAEffacer: boolean;
  code: boolean;
  objectif: string;
  /** « Je ne m'en souviens pas » : le calendrier s'ouvre sans règles notées. */
  calendrierOuvert: boolean;
};

const KEY = 'kiva.state';
export const DEFAULTS: State = { mode: 'cycle', lmp: null, semaineVue: null, valise: [], rdv: [], questions: [], naissance: null, bebeLog: [], vaccins: {}, mesures: [], visites: [], moral: [], ressenti: '', enfants: [], enfantId: 0, enfantNom: '', enfantTerme: null, enfantSexe: null, termeSource: null, termeDecalage: 0, bebes: null, grossesses: [], contraception: null, mesuresMere: [], mouvements: [], soinsMere: [], contractions: [], lieu: null, aideProposee: null, etape: null, allaitement: null, natures: {}, finRegles: {}, perte: null, masquerBebe: false, cycleDepuis: null, ouvrirPerte: false, contacts: [], sageFemme: '', prenom: '', intimite: false, empreinte: false, sauvegarde: false, sauvegardeLe: null, compte: null, iconeDiscrete: false, onboarded: false, entries: [], rappels: {}, heures: {}, nouvelles: false, nouvellesAEffacer: false, code: false, objectif: 'cycle', calendrierOuvert: false };
let state: State = { ...DEFAULTS };
const listeners = new Set<() => void>();

const SETTINGS_KEYS = ['mode', 'lmp', 'semaineVue', 'valise', 'rdv', 'questions', 'naissance', 'bebeLog', 'vaccins', 'mesures', 'visites', 'moral', 'ressenti', 'enfants', 'enfantId', 'enfantNom', 'enfantTerme', 'termeSource', 'termeDecalage', 'bebes', 'grossesses', 'contraception', 'mesuresMere', 'mouvements', 'soinsMere', 'contractions', 'lieu', 'enfantSexe', 'aideProposee', 'etape', 'allaitement', 'natures', 'finRegles', 'perte', 'masquerBebe', 'cycleDepuis', 'ouvrirPerte', 'contacts', 'sageFemme', 'prenom', 'intimite', 'empreinte', 'sauvegarde', 'sauvegardeLe', 'compte', 'iconeDiscrete', 'onboarded', 'rappels', 'heures', 'nouvelles', 'nouvellesAEffacer', 'code', 'objectif', 'calendrierOuvert'] as const;
type SettingsKey = (typeof SETTINGS_KEYS)[number];

const reglagesDe = (p: Partial<State>) => Object.fromEntries(SETTINGS_KEYS.filter((k) => k in p && p[k as SettingsKey] !== undefined).map((k) => [k, JSON.stringify(p[k as SettingsKey])]));
async function persistSettings(p: Partial<State>) { await (await openDb()).appliquer([], [], reglagesDe(p)); }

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
  // une sauvegarde plus ancienne ne contient pas tout : ce qui manque revient à zéro, sans rester mélangé aux données de ce téléphone
  const manquants = Object.fromEntries(BACKUP_KEYS.filter((k) => !(k in reglages)).map((k) => [k, DEFAULTS[k]]));
  const p = { ...manquants, ...reglages, onboarded: true } as Partial<State>;
  // un export fait sans le suivi de l'intimité ne contient pas ces saisies : on garde celles du téléphone au lieu de les perdre
  if (!entries.some((e) => e.kind === 'intimite')) { const pris = new Set(entries.map((e) => e.id)); entries = [...entries, ...state.entries.filter((e) => e.kind === 'intimite' && !pris.has(e.id))]; }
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
  let gone: number[] = [], changed: Entry[] = [];
  if (p.entries) {
    gone = before.filter((e) => !p.entries!.some((n) => n.id === e.id)).map((e) => e.id);
    // nouvelles saisies, et saisies gardant le même identifiant mais dont le contenu a changé
    const avant = new Map(before.map((e) => [e.id, e]));
    changed = p.entries.filter((n) => { const e = avant.get(n.id); return e !== n && (!e || JSON.stringify(e) !== JSON.stringify(n)); });
  }
  // saisies et réglages d'une même action : écrits ensemble, pour ne jamais en garder la moitié
  const reglages = reglagesDe(p);
  if (gone.length || changed.length || Object.keys(reglages).length) ecrire(async () => (await openDb()).appliquer(gone, changed, reglages));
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
  await (await import('./nouvelles')).arreterNouvelles();
  if (state.compte) await (await import('./auth')).deconnecter();
  effacerPannes();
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
/** Début ou correction d'une grossesse. Une nouvelle grossesse repart sans les anciens rendez-vous. */
export function startPregnancy(lmp: string, source: SourceTerme, decalage = 0) {
  const neuve = !state.lmp;
  setState({ lmp, termeSource: source, termeDecalage: decalage, mode: 'grossesse', semaineVue: null, ...(neuve ? { rdv: state.rdv.filter((r) => r.date >= lmp), bebes: null } : {}) });
}
/** Fin de grossesse : elle est rangée dans son dossier, et les anciennes règles ne servent plus aux prévisions. */
export function endPregnancy(date: string, issue: Issue = 'autre') {
  const { bebes, rdv, questions, grossesses, termeDecalage, mesuresMere: mesures, soinsMere: soins } = state;
  // le dossier garde le vrai premier jour des dernières règles, sans les jours ajoutés pour un cycle long
  const lmp = state.lmp && plus(state.lmp, -termeDecalage);
  const suivie = !!state.lmp || state.mode === 'grossesse'; // même sans date connue, plus aucun rendez-vous de grossesse après
  setState({
    lmp: null, termeSource: null, termeDecalage: 0, bebes: null, semaineVue: null, valise: [], cycleDepuis: date,
    ...(lmp ? { grossesses: [...grossesses, { lmp, fin: date, issue, bebes, rdv, questions, mesures, soins }] } : {}),
    ...(suivie ? { rdv: [], questions: [], mesuresMere: [], mouvements: [], soinsMere: [], contractions: [] } : {}),
  });
}
export const SAIGNEMENT_GROSSESSE = 'Saignement pendant la grossesse';
/** Grossesse notée par erreur : elle disparaît, le cycle reprend. Les saignements notés entre-temps peuvent redevenir des règles. */
export function cancelPregnancy(saignementsEnRegles: boolean) {
  const { lmp } = state;
  setState({
    lmp: null, termeSource: null, termeDecalage: 0, bebes: null, semaineVue: null, mode: 'cycle',
    ...(saignementsEnRegles ? { entries: state.entries.map((e) => (e.kind === 'saignement' && e.label === SAIGNEMENT_GROSSESSE && (!lmp || e.date >= lmp) ? { ...e, kind: 'regles' as const, label: 'Règles' } : e)) } : {}),
  });
}
/** Remplace la fiche affichée et les fiches rangées en une seule écriture. */
export const setFiches = (f: Fiche & { enfants: Enfant[] }) => setState({ ...FICHE_VIDE, ...ficheDe(f), enfants: f.enfants });

/** Grossesse en cours d'après les dernières règles, ou null. */
export function getPregnancy(s: State = state): Pregnancy | null { return s.lmp ? pregnancy(s.lmp, iso(today())) : null; }
/** Semaine à afficher : celle choisie, sinon la semaine en cours. Null si aucune date n'est connue ou si le terme est largement dépassé : on n'invente pas de semaine. */
export function weekShown(s: State = state): number | null {
  if (s.semaineVue !== null) return Math.min(42, Math.max(4, s.semaineVue));
  const p = getPregnancy(s);
  return p && !p.overdue ? Math.max(4, p.weeks) : null;
}
const jourFlux = (e: Entry) => ({ date: e.date, flux: fluxOf(e), precise: !!e.flux || /flux/i.test(e.detail) });
/**
 * Saignements notés comme règles depuis la dernière fin de grossesse, chacun classé (règles, entre les règles, à confirmer).
 * Les suites de l'accouchement ou de la perte n'en font pas partie, sauf si la personne a dit que ses règles sont revenues.
 */
export function getPeriodes(s: State = state): Classe[] {
  const debut = cycleDepuis(s), suites = reglesDepuis(s);
  const confirme = Object.keys(s.natures).filter((d) => s.natures[d] === 'regles' && (!debut || d >= debut)).sort()[0];
  const min = [suites, suites && confirme].filter((x): x is string => !!x).sort()[0] ?? null;
  return classer(periods(s.entries.filter((e) => e.kind === 'regles' && (!min || e.date >= min)).map(jourFlux)), s.natures);
}
/** Toutes les périodes de règles notées, coupées à chaque fin de grossesse (pour les tendances et le rapport). */
export function getHistorique(s: State = state): { periodes: Classe[]; coupures: string[] } {
  const coupures = [s.cycleDepuis, s.naissance, s.perte?.date, ...s.enfants.map((e) => e.naissance), ...s.grossesses.flatMap((g) => [g.lmp, g.fin])].filter((x): x is string => !!x).sort();
  const morceaux = new Map<number, Classe[]>();
  for (const p of periods(s.entries.filter((e) => e.kind === 'regles').map(jourFlux))) {
    const i = coupures.filter((c) => c < p.start).length; // le début de grossesse est le premier jour des dernières règles : elles restent avant la coupure
    morceaux.set(i, [...(morceaux.get(i) ?? []), { ...p, nature: 'regles', ecart: null }]);
  }
  return { periodes: [...morceaux.keys()].sort((a, b) => a - b).flatMap((i) => classer(morceaux.get(i)!, s.natures)), coupures };
}
export const reglesRevenues = (s: State = state) => getPeriodes(s).some((p) => p.nature === 'regles');
/** Saignement à confirmer le plus récent (« était-ce le début de vos règles ? »), ou null. */
export function getAConfirmer(s: State = state): Classe | null { return blocage(s, true) || hormonale(s.contraception) ? null : getPeriodes(s).filter((p) => p.nature === 'a-confirmer').at(-1) ?? null; }

/** Estimations du cycle d'après les règles notées, la situation et la date d'aujourd'hui. Tout ce qui prévoit passe par ici. */
export function getAnalysis(s: State = state): Analysis {
  const ps = getPeriodes(s).filter((p) => p.nature === 'regles'), t = iso(today());
  // durée réelle des règles : séries terminées, d'au moins 2 jours notés (un seul jour noté ne dit pas la durée)
  const fin = (p: Classe) => [p.end, s.finRegles[p.start] ?? ''].sort()[1];
  const durees = ps.filter((p) => s.finRegles[p.start] || gap(t, p.end) > 1).filter((p) => s.finRegles[p.start] || p.end !== p.start).map((p) => gap(fin(p), p.start) + 1);
  const der = ps.at(-1);
  const test = s.entries.filter((e) => e.kind === 'test' && /^Positif/.test(e.detail)).map((e) => e.date).sort().at(-1) ?? null;
  return analyse(ps.map((p) => p.start), t, durees, { etape: s.etape, contraception: s.contraception, bloque: blocage(s, ps.length > 0), dernierJour: der ? fin(der) : null, finies: !!der && !!s.finRegles[der.start], testPositif: test });
}
/** Avertit les écrans que la date a changé (retour dans l'app, minuit). */
export function refreshToday() { state = { ...state }; listeners.forEach((l) => l()); }
/** Saisies visibles : celles d'intimité n'apparaissent que si le suivi est activé. */
export const visibleEntries = (s: State = state) => s.entries.filter((e) => e.kind !== 'intimite' || s.intimite);
/** Premier jour des dernières règles notées, ou null s'il n'y en a aucune. */
export function lastPeriodStart(s: State = state): string | null {
  return getPeriodes(s).filter((p) => p.nature === 'regles').at(-1)?.start ?? null;
}

/** Tout ce qui sert à choisir les lectures proposées. */
export function getContexte(s: State = state): Contexte {
  const t = iso(today()), a = getAnalysis(s), p = getPregnancy(s);
  const perte = a.bloque === 'perte' || (!!s.perte && gap(t, s.perte.date) <= 90 && s.mode === 'cycle' && !s.naissance);
  const situation = s.mode === 'grossesse' || (s.lmp && s.mode !== 'naissance') ? 'grossesse' : s.mode === 'naissance' ? 'enfant' : perte ? 'perte' : s.mode === 'conception' ? 'conception' : 'cycle';
  return { jour: t, situation, analyse: a, entries: s.entries, semaine: p && !p.overdue ? p.weeks : null, bebes: s.bebes, ageEnfant: s.naissance ? Math.max(0, gap(t, s.naissance)) : null, etape: s.etape, contraception: !!s.contraception, allaitement: s.allaitement, masquerBebe: s.masquerBebe };
}
