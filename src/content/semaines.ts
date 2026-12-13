import { CONSEILS } from './conseils';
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

const T = {
  1: { bebe: 'Les organes se mettent en place. Tout est encore très petit.', corps: [['Fatigue', 'Envie de dormir plus que d’habitude'], ['Nausées', 'Possibles, surtout le matin'], ['Seins sensibles', 'Un soutien-gorge souple aide']], conseils: [['Petits repas', 'Mangez peu, mais souvent'], ['Repos', 'Dormez dès que vous le pouvez'], ['Boire', 'De l’eau régulièrement']], demander: [['Premier rendez-vous', 'Quand le fixer ?'], ['Examens', 'Lesquels faire ce trimestre ?'], ['Médicaments', 'Lesquels éviter ?']], carte: ['Premier rendez-vous', 'À prévoir avec votre sage-femme'] },
  2: { bebe: 'Il bouge, avale et perçoit de plus en plus les sons graves.', corps: [['Jambes lourdes', 'Surélevez les pieds, marchez un peu'], ['Énergie', 'Elle revient souvent ce trimestre'], ['Ventre', 'Il s’arrondit, c’est normal']], conseils: [['Bien manger', 'Fer : feuilles vertes, haricots'], ['Mieux dormir', 'Sur le côté, avec un coussin'], ['Bouger', 'Une marche tranquille chaque jour']], demander: [['Échographie', 'Quand est celle du 2e trimestre ?'], ['Fer', 'Faut-il des compléments ?'], ['Mouvements', 'Lesquels sont normaux ?']], carte: ['Échographie du 2e trimestre', 'Préparez vos questions'] },
  3: { bebe: 'Il grossit et se prépare à naître. Il bouge moins à l’aise mais reste actif.', corps: [['Essoufflement', 'Le dos et le souffle sont sollicités'], ['Contractions', 'Les contractions d’entraînement sont possibles'], ['Sommeil', 'Plus difficile en fin de grossesse']], conseils: [['Valise', 'Préparez-la dès maintenant'], ['Maternité', 'Repérez le chemin et le transport'], ['Repos', 'Plusieurs fois par jour']], demander: [['Départ', 'Quand partir à la maternité ?'], ['Accompagnement', 'Qui m’accompagne à l’accouchement ?'], ['Travail', 'Comment en reconnaître le début ?']], carte: ['Votre valise', 'À préparer pour la maternité'] },
} as const;
const SPECIAL: Record<number, string> = { 4: 'L’embryon vient de s’installer. Ce stade est très précoce.', 8: 'Les bras et les jambes se dessinent. Le cœur bat.', 12: 'Il a maintenant tous ses organes. Les doigts sont formés.', 20: 'La moitié du chemin. Vous commencez souvent à sentir ses mouvements.', 28: 'Il ouvre les yeux et réagit à la lumière et aux sons.', 36: 'Ses poumons sont presque prêts. Il descend peu à peu.', 40: 'Le terme estimé est là. Un accouchement peut se faire avant ou après cette date.' };

/** Trois conseils propres à la semaine, tirés d'une réserve de conseils qui ne se répètent pas d'une semaine à l'autre. */
export function conseilsDe(w: number): Item[] {
  const l = CONSEILS.filter((c) => c.de <= w && w <= c.a);
  const dep = (w * 3) % l.length;
  return [0, 1, 2].map((k) => { const c = l[(dep + k) % l.length]; return [c.t, c.d, c.plus] as const; });
}

export function semaine(sa: number): Semaine {
  const w = Math.min(42, Math.max(4, sa));
  const r = repere(w); const t = T[w <= 13 ? 1 : w <= 27 ? 2 : 3];
  return { sa: w, taille: fmtCm(r.cm), poids: fmtG(r.g), comme: r.comme, bebe: SPECIAL[w] ?? t.bebe, corps: t.corps, conseils: conseilsDe(w), demander: t.demander, titreCarte: t.carte[0], sousCarte: t.carte[1] };
}
