import type { Entry } from '../data/db/types';

/** Contenu du fichier d'export : saisies et réglages. Le code de verrouillage n'y figure jamais. */
export function buildExport(entries: Entry[], settings: Record<string, unknown>, now: string) {
  const { code: _c, pin: _p, ...reste } = settings as Record<string, unknown>; void _c; void _p;
  return JSON.stringify({ application: 'Kiva', exporteLe: now, avertissement: 'Fichier non chiffré : toute personne qui l’ouvre peut lire vos données de santé.', reglages: reste, saisies: entries }, null, 2);
}
