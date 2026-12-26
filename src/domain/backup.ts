import type { Entry } from '../data/db/types';

/** Ce qui part dans la sauvegarde (toujours chiffré avant l'envoi). Jamais : code, empreinte, compte, état de l'interface. */
export const BACKUP_KEYS = ['mode', 'lmp', 'semaineVue', 'valise', 'rdv', 'questions', 'naissance', 'bebeLog', 'vaccins', 'mesures', 'visites', 'moral', 'ressenti', 'enfants', 'enfantId', 'enfantNom', 'enfantTerme', 'termeSource', 'termeDecalage', 'bebes', 'grossesses', 'contraception', 'mesuresMere', 'mouvements', 'soinsMere', 'contractions', 'lieu', 'enfantSexe', 'aideProposee', 'etape', 'allaitement', 'natures', 'finRegles', 'perte', 'masquerBebe', 'cycleDepuis', 'ouvrirPerte', 'contacts', 'sageFemme', 'prenom', 'intimite', 'rappels', 'heures', 'objectif'] as const;

export function buildBackup(entries: Entry[], state: Record<string, unknown>, now: string): string {
  const reglages: Record<string, unknown> = {};
  for (const k of BACKUP_KEYS) if (k in state) reglages[k] = state[k];
  return JSON.stringify({ application: 'Kiva', v: 1, le: now, reglages, saisies: entries });
}

export type Restauration = { entries: Entry[]; reglages: Record<string, unknown>; le: string };
const vraieDate = (d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const estSaisie = (e: unknown): e is Entry => { const o = e as Entry; return !!o && typeof o === 'object' && Number.isFinite(o.id) && vraieDate(o.date) && typeof o.kind === 'string' && typeof o.label === 'string'; };
const objet = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v), texte = (v: unknown) => typeof v === 'string', nombre = (v: unknown) => Number.isFinite(v), oui = (v: unknown) => typeof v === 'boolean';
const ou = (f: (v: unknown) => boolean) => (v: unknown) => v === null || f(v), liste = (f: (v: unknown) => boolean) => (v: unknown) => Array.isArray(v) && v.every(f);
/** Le type attendu de chaque réglage : une valeur abîmée est ignorée (elle revient à zéro), sinon l'application ne s'ouvrirait plus. */
const TYPES: Record<(typeof BACKUP_KEYS)[number], (v: unknown) => boolean> = {
  mode: (v) => ['cycle', 'conception', 'grossesse', 'naissance'].includes(v as string), lmp: ou(vraieDate), semaineVue: ou(nombre), valise: liste(texte), rdv: liste((v) => objet(v) && vraieDate((v as { date: unknown }).date)), questions: liste(texte),
  naissance: ou(vraieDate), bebeLog: liste(objet), vaccins: objet, mesures: liste(objet), visites: liste((v) => objet(v) && vraieDate((v as { date: unknown }).date)), moral: liste(objet), ressenti: texte,
  enfants: liste((v) => objet(v) && ['mesures', 'visites', 'bebeLog'].every((k) => Array.isArray((v as Record<string, unknown>)[k])) && objet((v as Record<string, unknown>).vaccins)), enfantId: nombre, enfantNom: texte, enfantTerme: ou(vraieDate),
  termeSource: ou(texte), termeDecalage: nombre, bebes: ou(nombre), grossesses: liste((v) => objet(v) && vraieDate((v as { fin: unknown }).fin)), contraception: ou((v) => objet(v) && vraieDate((v as { debut: unknown }).debut)), mesuresMere: liste(objet), mouvements: liste(objet), soinsMere: liste(objet), contractions: liste(objet),
  lieu: ou(objet), enfantSexe: ou(texte), aideProposee: ou(vraieDate), etape: ou(texte), allaitement: ou(texte), natures: objet, finRegles: objet, perte: ou((v) => objet(v) && vraieDate((v as { date: unknown }).date)), masquerBebe: oui, cycleDepuis: ou(vraieDate), ouvrirPerte: oui,
  contacts: liste(objet), sageFemme: texte, prenom: texte, intimite: oui, rappels: objet, heures: objet, objectif: texte,
};

/** Relit un fichier « Exporter mes données ». Il ne contient ni compte, ni code, ni numéros : ils restent ceux de ce téléphone. */
export function readExport(texte: string): Restauration | null {
  try {
    const o = JSON.parse(texte) as { application?: string; exporteLe?: string };
    return o.application === 'Kiva' && o.exporteLe ? readBackup(JSON.stringify({ ...o, v: 1, le: o.exporteLe })) : null;
  } catch { return null; }
}
/** Relit une sauvegarde déchiffrée : seules les clés connues et les saisies valides sont gardées. */
export function readBackup(texte: string): Restauration | null {
  try {
    const o = JSON.parse(texte) as { application?: string; v?: number; le?: string; reglages?: Record<string, unknown>; saisies?: unknown[] };
    if (o.application !== 'Kiva' || o.v !== 1 || !Array.isArray(o.saisies)) return null;
    const reglages: Record<string, unknown> = {};
    for (const k of BACKUP_KEYS) if (o.reglages && k in o.reglages && TYPES[k](o.reglages[k])) reglages[k] = o.reglages[k];
    return { entries: o.saisies.filter(estSaisie).map((e) => ({ ...e, detail: typeof e.detail === 'string' ? e.detail : '' })), reglages, le: String(o.le ?? '') };
  } catch { return null; }
}
/** Une copie Firestore ne peut pas dépasser 1 Mio : on refuse avant l'envoi. */
export const tropGros = (p: { ct: string }) => p.ct.length > 900_000;
