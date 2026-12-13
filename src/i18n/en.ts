// Dictionnaire français → anglais. Les clés contenant {} sont des modèles (le {} prend un nombre ou un nom).
import { UI } from './en_ui';
import { MORE } from './en_more';

const tout: Record<string, string> = { ...UI, ...MORE };
export const DICT: Record<string, string> = {};
export const MOTIFS: [string, string][] = [];
for (const [fr, en] of Object.entries(tout)) {
  if (fr.includes('{}')) MOTIFS.push([fr, en]); else DICT[fr] = en;
}
// Les modèles les plus précis (le plus de texte fixe) passent en premier.
MOTIFS.sort((a, b) => b[0].replace(/\{\}/g, '').length - a[0].replace(/\{\}/g, '').length);
