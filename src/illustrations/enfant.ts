// L'enfant qui grandit : dessins nouveaux dans le style des maquettes. Avant 4 mois, c'est la mère et son bébé de la maquette PostAccueil.
// Repères larges, sans norme : chaque enfant avance à son rythme.
const PEAU = '#8D5138', OMBRE = '#76442F', NOIR = '#2E1B1A', BOUCHE = '#5E2A22', CREME = '#F3DDBD', BRIQUE = '#B5543A', OCRE = '#DE9F45', FEUILLE = '#9DAF93';
const T = (d: string, c: string, l: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const P = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;
const C = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
const E = (x: number, y: number, a: number, b: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
const membre = (d: string, l: number, c = PEAU, o = OMBRE) => T(d, o, l + 2.6) + T(d, c, l);

const plante = (x: number, y: number, s: number, r: number) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})">${T('M0 0Q10 -55 0 -112', FEUILLE, 3)}${[-22, -44, -66, -86].map((v, i) => [-32, 212].map((a) => `<g transform="translate(${[2.9, 4.7, 4.8, 3.3][i]},${v}) rotate(${a})">${P('M0 0C10 -12 30 -12 36 -4C28 8 10 8 0 0Z', FEUILLE)}</g>`).join('')).join('')}<g transform="translate(0,-106) rotate(-90)">${P('M0 0C10 -12 28 -12 34 0C26 10 8 10 0 0Z', FEUILLE)}</g></g>`;
/** Visage de face, yeux ouverts, sourire. r = 30 */
const tete = (cheveux: string, dents = false) => `${E(-30, 3, 5, 7, OMBRE)}${E(30, 3, 5, 7, OMBRE)}${C(0, 0, 30, PEAU)}${cheveux}${C(-11, 3, 3.2, NOIR)}${C(11, 3, 3.2, NOIR)}${C(-10, 2, 1, '#fff')}${C(12, 2, 1, '#fff')}${T('M-16 -5q5 -3 10 -1M6 -6q5 -2 10 1', NOIR, 1.6)}${T('M-2 9q2 2 4 0', OMBRE, 1.8)}${P('M-9 14Q0 24 9 14Q0 17 -9 14Z', BOUCHE)}${dents ? P('M-4 15.300Q0 16.600 4 15.300L3.500 18H-3.500Z', '#fff') : ''}${C(-19, 11, 5, '#C46B52', 0.5)}${C(19, 11, 5, '#C46B52', 0.5)}`;
const duvet = P('M-29 -7C-27 -34 27 -34 29 -7C14 -20 -14 -20 -29 -7Z', NOIR);
const boucles = P('M-30 -5C-30 -36 30 -36 30 -5C16 -19 -16 -19 -30 -5Z', NOIR) + [-24, -14, -3, 8, 18, 25].map((x, i) => C(x, [-19, -28, -32, -31, -26, -17][i], 8, NOIR)).join('');
const couettes = `${C(-27, -24, 13, NOIR)}${C(27, -24, 13, NOIR)}${T('M-19 -21q-4 3 -4 7', OCRE, 4)}${T('M19 -21q4 3 4 7', OCRE, 4)}${P('M-30 -4C-30 -36 30 -36 30 -4C18 -18 6 -20 0 -27C-6 -20 -18 -18 -30 -4Z', NOIR)}`;
const tapis = `${E(110, 226, 92, 13, '#C9D6C6')}${E(110, 222, 88, 11, '#F0E2C4')}${T('M34 222q38 9 76 9t76 -9', OCRE, 2, 0.7)}`;
const cube = (x: number, y: number, c: string) => `<rect x="${x}" y="${y}" width="22" height="22" rx="5" fill="${c}"/><circle cx="${x + 11}" cy="${y + 11}" r="5" fill="#FEFAEF"/>`;

const scene = (fond: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-34 0 288 250">${plante(6, 228, 1.05, -8)}${plante(214, 230, 1.1, 8)}${fond}</svg>`;

/** 4 à 6 mois : sur le ventre, il relève la tête. */
const surLeVentre = () => scene(`${tapis}${membre('M150 200Q172 196 180 206', 14)}${membre('M146 206Q168 212 178 216', 14)}${P('M84 176C110 164 152 172 160 196C162 214 140 220 112 218C92 217 78 212 78 200Z', CREME)}${T('M104 178q14 20 4 38M128 178q14 18 6 38', '#D9C3A0', 2)}${membre('M92 196Q84 210 66 214', 12)}${membre('M104 202Q100 216 88 219', 12)}<g transform="translate(76,162) rotate(-8) scale(1.12)">${tete(duvet)}</g>${cube(22, 204, BRIQUE)}`);
/** 7 à 11 mois : il se tient assis et attrape. */
const assis = () => scene(`${tapis}${membre('M96 206Q72 200 62 214', 17)}${membre('M124 206Q148 200 158 214', 17)}${E(57, 216, 9, 7, PEAU)}${E(163, 216, 9, 7, PEAU)}${P('M84 146C78 168 76 196 82 214Q110 224 138 214C144 196 142 168 136 146Q110 138 84 146Z', OCRE)}${T('M88 152Q110 164 132 152', '#C4873A', 3)}${P('M82 200Q110 212 138 200L139 215Q110 225 81 215Z', '#fff')}${membre('M88 156Q66 170 74 186', 12, PEAU)}${membre('M132 156Q156 166 150 184', 12, PEAU)}<g transform="translate(150,190)">${C(0, 0, 13, BRIQUE)}${T('M-12 -3Q0 5 12 -3M-3 -12Q5 0 -3 12', '#FEFAEF', 2.2)}</g><g transform="translate(110,112) scale(1.18)">${tete(duvet)}</g>${cube(26, 204, '#365766')}`);
/** 12 à 23 mois : les premiers pas. */
const debout = () => scene(`${E(110, 236, 62, 8, '#C9D6C6')}${membre('M99 194L92 226', 15)}${membre('M121 194L132 222', 15)}${P('M82 222h15q3 11 -2 12H78Q74 226 82 222Z', OCRE)}${P('M126 218h14q9 8 4 13H127Q121 224 126 218Z', OCRE)}${P('M86 184Q110 192 134 184L137 208Q124 214 113 204L110 200L107 204Q94 214 83 208Z', '#365766')}${P('M88 132C82 152 82 176 85 190Q110 198 135 190C138 176 138 152 132 132Q110 124 88 132Z', BRIQUE)}${T('M86 158Q110 168 134 158M86 172Q110 182 135 172', '#F3DDBD', 3.4)}${membre('M91 140Q66 136 56 118', 12)}${membre('M129 140Q154 138 166 122', 12)}<g transform="translate(110,96) scale(1.14)">${tete(boucles, true)}</g>`);
/** 2 ans et plus : debout, avec un livre. */
const grand = () => scene(`${E(110, 240, 58, 7, '#C9D6C6')}${membre('M101 196L99 230', 13)}${membre('M119 196L121 230', 13)}${P('M88 227h16q3 10 -1 12H86Q81 231 88 227Z', '#B17F37')}${P('M116 227h16q7 4 2 12H117Q113 232 116 227Z', '#B17F37')}${P('M92 114C84 146 78 176 74 204Q110 216 146 204C142 176 136 146 128 114Q110 107 92 114Z', '#2C3C5E')}${[[92, 184], [110, 196], [128, 184], [98, 160], [122, 160], [110, 140]].map(([x, y]) => C(x, y, 3, CREME, 0.9)).join('')}${T('M94 116Q110 126 126 116', OCRE, 4)}${membre('M93 122Q70 142 92 160', 11)}${membre('M127 122Q150 142 128 160', 11)}<g transform="translate(110,160)">${P('M-24 -14Q-12 -19 0 -13Q12 -19 24 -14V12Q12 7 0 13Q-12 7 -24 12Z', BRIQUE)}${P('M-20 -12Q-10 -16 0 -11Q10 -16 20 -12V8Q10 4 0 9Q-10 4 -20 8Z', '#FEFAEF')}${T('M0 -11V9', '#C9A98A', 1.4)}</g>${C(90, 160, 6.5, PEAU)}${C(130, 160, 6.5, PEAU)}<g transform="translate(110,78) scale(1.08)">${tete(couettes, true)}</g>`);

export type Age = 'nouveau-ne' | 'bebe' | 'assis' | 'marche' | 'grand';
export const ageDessin = (mois: number): Age => (mois < 4 ? 'nouveau-ne' : mois < 7 ? 'bebe' : mois < 12 ? 'assis' : mois < 24 ? 'marche' : 'grand');
/** null : garder le dessin de la maquette (la mère et son bébé). */
export function dessinEnfant(mois: number): string | null {
  const a = ageDessin(mois);
  return a === 'nouveau-ne' ? null : { bebe: surLeVentre, assis, marche: debout, grand }[a]();
}
