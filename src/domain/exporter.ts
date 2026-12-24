import type { Entry } from '../data/db/types';

const EXCLUS = ['code', 'pin', 'empreinte', 'ressenti', 'compte', 'contacts', 'sageFemme', 'sauvegarde', 'sauvegardeLe'];

/** Contenu du fichier d'export : saisies et réglages. Le code de verrouillage n'y figure jamais. */
export function buildExport(entries: Entry[], settings: Record<string, unknown>, now: string) {
  // jamais exportés : le code, le texte privé « ressenti », le compte (e-mail, identifiant) et les numéros des proches
  const reste = Object.fromEntries(Object.entries(settings).filter(([k]) => !EXCLUS.includes(k)));
  return JSON.stringify({ application: 'Kiva', exporteLe: now, avertissement: 'Fichier non chiffré : toute personne qui l’ouvre peut lire vos données de santé.', reglages: reste, saisies: entries }, null, 2);
}
