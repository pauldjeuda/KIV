// Saisie de règles : flux, couleur et caillots sont facultatifs. Rien n'est inscrit si la personne ne l'a pas choisi.
import type { Flux } from './periods';

export type Regles = { detail: string; flux?: Flux };
export type ChoixRegles = { flux?: Flux; fluxTexte?: string; couleur?: string; caillots?: string };

/** Texte gardé avec la saisie : seulement ce qui a été choisi (« Flux moyen · brun · caillots : petits »). */
export const detailRegles = (c: ChoixRegles) => [c.fluxTexte && `Flux ${c.fluxTexte.toLowerCase()}`, c.couleur?.toLowerCase(), c.caillots && `caillots : ${c.caillots.toLowerCase()}`].filter(Boolean).join(' · ');

const morceaux = (detail: string) => {
  const l = detail.split('·').map((x) => x.trim()).filter(Boolean);
  return { flux: l.find((x) => /^flux /i.test(x)), caillots: l.find((x) => /^caillots/i.test(x)), couleur: l.find((x) => !/^(flux |caillots)/i.test(x)) };
};
/** Un même jour noté deux fois : le nouveau choix gagne, ce qui n'a pas été précisé cette fois est conservé. */
export function fusionnerRegles(avant: Regles, apres: Regles): Regles {
  const a = morceaux(avant.detail), b = morceaux(apres.detail), flux = apres.flux ?? avant.flux;
  return { detail: [b.flux ?? a.flux, b.couleur ?? a.couleur, b.caillots ?? a.caillots].filter(Boolean).join(' · '), ...(flux ? { flux } : {}) };
}
