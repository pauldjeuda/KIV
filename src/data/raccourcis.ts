/** Seules ces adresses sont acceptées (widget, appui long sur l'icône) : une autre application ne peut rien ouvrir d'autre. */
const CHEMINS: Record<string, string> = { accueil: '/tabs/accueil', saisie: '/saisie', aide: '/aide' };
export function cheminRaccourci(url?: string | null): string | null {
  const m = /^kiva:\/\/ouvrir\/([a-z]+)\/?$/.exec(url ?? '');
  return m && Object.hasOwn(CHEMINS, m[1]) ? CHEMINS[m[1]] : null;
}
