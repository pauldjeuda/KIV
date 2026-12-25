import { CONSEILS } from './conseils';
import { BEBE, PERIODES } from './semainesTextes';
// Contenu embarqué par semaine (4 à 42 SA). TEXTES D'EXEMPLE, NON VALIDÉS par un professionnel de santé.
export type Item = readonly [titre: string, detail: string, plus?: string];
export type Semaine = { sa: number; taille: string; poids: string; comme: string; bebe: string; corps: readonly Item[]; conseils: readonly Item[]; demander: readonly Item[]; titreCarte: string; sousCarte: string };

// repères approximatifs : [SA, taille (cm), poids (g), comparaison]
const REP: [number, number, number, string][] = [
  [4, 0.2, 0, 'une graine de pavot'], [6, 0.6, 0, 'un grain de riz'], [8, 1.6, 1, 'un haricot'], [10, 3.1, 4, 'une petite fraise'], [12, 5.4, 14, 'un citron vert'],
  [14, 8.7, 43, 'un citron'], [16, 11.6, 100, 'un avocat'], [18, 14.2, 190, 'une patate douce'], [20, 25.6, 300, 'une banane'], [22, 27.8, 430, 'une banane plantain'],
  [24, 30, 600, 'un épi de maïs'], [26, 35.6, 760, 'une aubergine'], [28, 37.6, 1000, 'un chou'], [30, 40, 1300, 'un gros chou'], [32, 42, 1700, 'un ananas'],
  [34, 45, 2150, 'un melon'], [36, 47, 2600, 'une papaye'], [38, 49, 3000, 'une pastèque moyenne'], [40, 51, 3400, 'une petite pastèque'], [42, 52, 3600, 'une pastèque'],
];
function repere(sa: number) {
  let lo = REP[0], hi = REP[REP.length - 1];
  for (const r of REP) { if (r[0] <= sa) lo = r; if (r[0] >= sa) { hi = r; break; } }
  if (hi[0] === lo[0]) return { cm: lo[1], g: lo[2], comme: lo[3] };
  const t = (sa - lo[0]) / (hi[0] - lo[0]);
  return { cm: lo[1] + (hi[1] - lo[1]) * t, g: lo[2] + (hi[2] - lo[2]) * t, comme: t < 0.5 ? lo[3] : hi[3] };
}
const fmtCm = (c: number) => (c < 1 ? `${Math.round(c * 10)} mm` : `${(Math.round(c * 10) / 10).toString().replace('.', ',')} cm`);
const fmtG = (g: number) => (g < 1 ? 'moins de 1 g' : g < 20 ? `${Math.round(g)} g` : g >= 1000 ? `${(Math.round(g / 100) / 10).toString().replace('.', ',')} kg` : `${Math.round(g / 10) * 10} g`);

// carte de suggestion de l'accueil, par trimestre
const CARTE = { 1: ['Premier rendez-vous', 'À prévoir avec votre sage-femme'], 2: ['Échographie du 2e trimestre', 'Préparez vos questions'], 3: ['Votre valise', 'À préparer pour la maternité'] } as const;

/** Trois conseils propres à la semaine, tirés d'une réserve de conseils qui ne se répètent pas d'une semaine à l'autre. */
export function conseilsDe(w: number): Item[] {
  const l = CONSEILS.filter((c) => c.de <= w && w <= c.a);
  const dep = (w * 3) % l.length;
  return [0, 1, 2].map((k) => { const c = l[(dep + k) % l.length]; return [c.t, c.d, c.plus] as const; });
}

export function semaine(sa: number): Semaine {
  const w = Math.min(42, Math.max(4, sa));
  const r = repere(w), carte = CARTE[w <= 13 ? 1 : w <= 27 ? 2 : 3], p = PERIODES.find((x) => w >= x.de && w <= x.a)!;
  return { sa: w, taille: fmtCm(r.cm), poids: fmtG(r.g), comme: r.comme, bebe: BEBE[w], corps: p.corps, conseils: conseilsDe(w), demander: p.demander, titreCarte: carte[0], sousCarte: carte[1] };
}

type Repere = readonly [court: string, long: string];
const EST = ' Ces repères sont des estimations, chaque grossesse avance à son rythme.';
/** « Son visage » et « Son ouïe » selon la semaine : jamais un stade qui n'est pas encore atteint. TEXTES D'EXEMPLE, NON VALIDÉS. */
export function reperesBebe(w: number): { visage: Repere; ouie: Repere } {
  const visage: Repere = w <= 13 ? ['Il se forme peu à peu', 'Au premier trimestre, le visage se forme peu à peu : les yeux, le nez et la bouche prennent leur place.' + EST]
    : w < 20 ? ['Les traits se précisent', 'Au début du 2e trimestre, les traits du visage se précisent. Les paupières restent fermées.' + EST]
    : w < 28 ? ['Cils et sourcils se dessinent', 'Vers le milieu de la grossesse, le visage se précise : les cils et les sourcils se dessinent, les paupières se forment.' + EST]
    : ['Il ouvre et ferme les yeux', 'Au 3e trimestre, le bébé peut ouvrir et fermer les yeux. Son visage s’arrondit.' + EST];
  const ouie: Repere = w < 18 ? ['Ses oreilles se forment', 'À ce stade, les oreilles se forment. Le bébé n’entend pas encore.' + EST]
    : w < 26 ? ['Il commence à percevoir les sons', 'Autour du milieu de la grossesse, le bébé commence peu à peu à percevoir les sons.' + EST]
    : ['Parlez-lui, chantez', 'Vers la fin du 2e trimestre, le bébé commence à percevoir les sons : votre voix, les battements de votre cœur, les bruits de la maison. Parlez-lui, chantez : cela vous fait du bien à tous les deux.' + EST];
  return { visage, ouie };
}
