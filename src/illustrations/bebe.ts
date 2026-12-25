// Le bébé, semaine après semaine (4 à 42 SA). Dessins nouveaux, faits avec les formes et les couleurs des maquettes
// (Grossesse8, 22 et 36), qui restent telles quelles dans src/assets : à 22 et 36 SA le résultat est celui de la maquette.
// Illustrations simplifiées, pas des images médicales. NON VALIDÉES par un professionnel de santé.
const PEAU = '#E9A58C', OMBRE = '#C38A75', TRAIT = '#BF8772', NOIR = '#2E1B1A', CORDON = '#D9867A';
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const entre = (w: number, a: number, b: number) => (w - a) / (b - a);
const r2 = (n: number) => Math.round(n * 100) / 100;
const trait = (d: string, c: string, l: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${r2(l)}" stroke-linecap="round" stroke-linejoin="round" opacity="${r2(o)}"/>`;
const membre = (d: string, l: number) => trait(d, OMBRE, l + 2.6) + trait(d, PEAU, l);
const rond = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r2(r)}" fill="${c}" opacity="${r2(o)}"/>`;

/** 4 et 5 SA : un tout petit amas, puis une forme allongée près de sa réserve. */
function debut(w: number): string {
  if (w <= 4) return `<g transform="scale(1.15)">${rond(0, 0, 15, '#F3B9A6')}${[[-5, -4], [5, -5], [0, 5], [-8, 4], [8, 4]].map(([x, y]) => rond(x, y, 4.6, PEAU)).join('')}</g>`;
  return `${rond(16, 8, 13, '#F5D3A4')}${trait('M6 2q4 4 6 5', TRAIT, 2.4)}<path d="M-8 -15C4 -17 8 -6 4 4C0 14 -10 17 -14 11C-8 9 -5 4 -8 -1C-14 -4 -15 -13 -8 -15Z" fill="${PEAU}"/>`;
}
/** 6 à 10 SA : l'embryon de la maquette (8 SA) ; la queue s'efface, les bras et les jambes s'allongent. */
function embryon(w: number): string {
  const s = r2(lerp(0.6, 0.94, entre(w, 6, 10))), bras = lerp(0.35, 1.25, entre(w, 6, 10));
  return `<g transform="scale(${s})">
<path d="M-2 -34C24 -36 36 -12 26 10C18 30 -6 38 -18 26C-24 18 -14 12 -6 18C6 20 12 8 6 0C-20 6 -30 -32 -2 -34Z" fill="${PEAU}"/>${rond(-8, -19, 3.5, NOIR)}
<g transform="translate(14,8) scale(${r2(bras)}) translate(-14,-8)">${trait('M14 8q12 0 12 10', TRAIT, 6 / Math.max(1, bras))}</g><g transform="translate(-2,16) scale(${r2(bras)}) translate(2,-16)">${trait('M-2 16q4 10 -4 14', TRAIT, 6 / Math.max(1, bras))}</g>
${w <= 8 ? trait('M-18 26q-14 12 -26 40', TRAIT, 3) : trait('M2 22C-4 44 -26 34 -34 50', CORDON, 3.6)}</g>`;
}
/** 11 SA et après : le bébé de la maquette (22 et 36 SA). Tête grosse au début, puis membres qui s'épaississent ; il se tourne tête en bas vers 28 à 34 SA. */
function bebe(w: number): string {
  const t = entre(w, 11, 22), ep = lerp(0.52, 1, t) * lerp(1, 1.06, entre(w, 36, 42)); // épaisseur des membres
  const tete = lerp(27, 24, t), corps = lerp(0.74, 1, t);
  const s = w <= 22 ? lerp(0.74, 0.95, t) : w <= 36 ? lerp(0.95, 1.121, entre(w, 22, 36)) : lerp(1.121, 1.19, entre(w, 36, 42));
  const rot = w < 23 ? lerp(-26, -8, t) : w <= 27 ? lerp(-8, 24, entre(w, 22, 27)) : lerp(24, 150, entre(w, 27, 34));
  const cheveux = lerp(0, 1, entre(w, 17, 22)), cils = lerp(0, 1, entre(w, 20, 26)), joues = entre(w, 28, 38);
  const yeux = w === 28 || w === 30 || w === 32 // au 3e trimestre, il ouvre parfois les yeux
    ? `${rond(-17, -27, 2.3, NOIR)}${rond(1, -28.5, 2.3, NOIR)}` : trait('M-22 -28q5 4 10 0M-4 -30q5 4 10 0', w < 14 ? TRAIT : NOIR, 1.8);
  return `<g transform="rotate(${r2(rot)}) scale(${r2(s)})">
${trait('M6 14C40 30 20 62 -30 46', CORDON, 4)}
<g transform="translate(-2,-8) scale(${r2(corps)}) translate(2,8)"><path d="M-6 -10C24 -8 40 14 30 34C20 52 -12 50 -22 34C-30 16 -22 -8 -6 -10Z" fill="${PEAU}"/>
${membre('M18 34Q-6 44 -22 22', 15 * ep)}${membre('M24 24Q2 26 -14 8', 13 * ep)}<ellipse cx="-23" cy="19" rx="${r2(8 * ep)}" ry="${r2(5 * ep)}" fill="${PEAU}"/>
${membre('M6 0Q-10 14 -26 0', 9 * ep)}${rond(-27, -3, 6 * ep, PEAU)}</g>
${rond(-8, -28, tete, PEAU)}${joues > 0 ? rond(-22, -19, 4.5, '#E58F7C', 0.55 * joues) + rond(5, -21, 4.5, '#E58F7C', 0.55 * joues) : ''}${yeux}
${cils > 0 ? trait('M-23 -35q5 -3 10 -1M-5 -37q5 -3 10 0', TRAIT, 1.3, cils) : ''}${trait('M-9 -23q-1 5 3 6', TRAIT, 1.6)}${trait(w >= 30 ? 'M-14 -13q6 5 11 0' : 'M-13 -12q5 3 9 0', '#B8615A', 2)}
<ellipse cx="10" cy="-28" rx="${r2(lerp(2.4, 4, t))}" ry="${r2(lerp(3.6, 6, t))}" fill="${TRAIT}"/>
${cheveux > 0 ? trait('M-20 -46q14 -10 30 0M-12 -50q8 -4 16 1', NOIR, 1.6, cheveux) : ''}${w >= 38 ? trait('M-26 -42q18 -16 38 -1', NOIR, 2.2) : ''}</g>`;
}
const unBebe = (w: number) => (w <= 5 ? debut(w) : w <= 10 ? embryon(w) : bebe(w));

/** Dessin complet dans son cercle. `nombre` : 2 pour des jumeaux, 3 pour trois bébés ou plus. */
export function dessinBebe(sa: number, nombre = 1): string {
  const w = Math.min(42, Math.max(4, Math.round(sa)));
  const place = nombre >= 3 ? [[-25, -17, 0.5, -8], [25, -17, 0.5, 14], [0, 27, 0.5, 0]] : nombre === 2 ? [[-26, -9, 0.6, -10], [25, 11, 0.6, 12]] : [[0, 0, 1, 0]];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g transform="translate(80,80) scale(1.08)">${rond(0, 0, 70, '#F6C3BA')}${rond(0, 0, 60, '#FAD3CB')}${place.map(([x, y, s, r]) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})">${unBebe(w)}</g>`).join('')}</g></svg>`;
}

/** Largeur du ventre dans le dessin de la mère : 1 à 22 SA et 1,4 à 36 SA dans les maquettes. */
export const ventre = (sa: number) => r2(sa <= 22 ? lerp(0.62, 1, entre(sa, 14, 22)) : sa <= 36 ? lerp(1, 1.4, entre(sa, 22, 36)) : lerp(1.4, 1.5, entre(sa, 36, 41)));
/** Même dessin, avec le ventre de la semaine. `brut` : le SVG de la maquette (Grossesse22-1 ou Grossesse36-1). */
export const avecVentre = (brut: string, sa: number, nombre = 1) => brut.replace(/<g transform="scale\(1\.[04],1\)">/, `<g transform="scale(${r2(ventre(sa) + (nombre > 1 ? 0.12 : 0))},1)">`);
export const enUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
