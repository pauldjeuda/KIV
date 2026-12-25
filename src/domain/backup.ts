import type { Entry } from '../data/db/types';

/** Ce qui part dans la sauvegarde (toujours chiffré avant l'envoi). Jamais : code, empreinte, compte, état de l'interface. */
export const BACKUP_KEYS = ['mode', 'lmp', 'semaineVue', 'valise', 'rdv', 'questions', 'naissance', 'bebeLog', 'vaccins', 'mesures', 'visites', 'moral', 'ressenti', 'enfants', 'enfantId', 'enfantNom', 'enfantTerme', 'termeSource', 'termeDecalage', 'bebes', 'grossesses', 'contraception', 'mesuresMere', 'mouvements', 'soinsMere', 'contractions', 'lieu', 'enfantSexe', 'aideProposee', 'etape', 'allaitement', 'natures', 'finRegles', 'perte', 'masquerBebe', 'cycleDepuis', 'ouvrirPerte', 'contacts', 'sageFemme', 'prenom', 'intimite', 'rappels', 'heures', 'objectif'] as const;

export function buildBackup(entries: Entry[], state: Record<string, unknown>, now: string): string {
  const reglages: Record<string, unknown> = {};
  for (const k of BACKUP_KEYS) if (k in state) reglages[k] = state[k];
  return JSON.stringify({ application: 'Kiva', v: 1, le: now, reglages, saisies: entries });
}

export type Restauration = { entries: Entry[]; reglages: Record<string, unknown>; le: string };
const estSaisie = (e: unknown): e is Entry => { const o = e as Entry; return !!o && Number.isFinite(o.id) && /^\d{4}-\d{2}-\d{2}$/.test(String(o.date)) && typeof o.kind === 'string' && typeof o.label === 'string'; };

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
    for (const k of BACKUP_KEYS) if (o.reglages && k in o.reglages) reglages[k] = o.reglages[k];
    return { entries: o.saisies.filter(estSaisie), reglages, le: String(o.le ?? '') };
  } catch { return null; }
}
/** Une copie Firestore ne peut pas dépasser 1 Mio : on refuse avant l'envoi. */
export const tropGros = (p: { ct: string }) => p.ct.length > 900_000;
