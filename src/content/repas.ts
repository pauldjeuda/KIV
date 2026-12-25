// Le conseil en haut de « Bien manger », selon le moment de vie. TEXTES D'EXEMPLE, NON VALIDÉS par un professionnel de santé.
import type { Contexte } from '../domain/recos';
import { signaux } from '../domain/recos';

export type ConseilRepas = { sur: string; titre: string; texte: string; article?: string };
export function conseilRepas(c: Contexte): ConseilRepas {
  const s = signaux(c.entries, c.jour);
  if (c.situation === 'grossesse' && !c.masquerBebe) {
    const w = c.semaine;
    if (w !== null && w < 14) return { sur: 'POUR VOUS', titre: 'Manger peu, mais souvent', texte: 'Au début de la grossesse, de petits repas passent mieux. Prenez l’acide folique et le fer donnés au centre de santé.', article: 'nausees' };
    if (w !== null && w < 28) return { sur: 'POUR VOUS', titre: 'Un peu plus de fer', texte: 'Ajoutez chaque jour des feuilles vertes bien cuites, des haricots ou du poisson, avec un fruit. Tout doit être bien cuit.', article: 'anemie-grossesse' };
    return { sur: 'POUR VOUS', titre: 'De plus petites portions', texte: 'Le bébé prend de la place : mangez moins à la fois, avec une collation de plus dans la journée, et buvez régulièrement.', article: 'manger-enceinte' };
  }
  if (c.situation === 'enfant' && !c.masquerBebe) {
    if (c.ageEnfant !== null && c.ageEnfant >= 183) return { sur: 'POUR VOTRE ENFANT', titre: 'Des repas adaptés à son âge', texte: 'Il mange maintenant avec vous, en plus du lait. Mettez sa part de côté avant d’ajouter le sel et le piment.', article: c.ageEnfant < 365 ? 'diversification' : 'repas-enfant' };
    return c.allaitement === 'non' ? { sur: 'POUR VOUS', titre: 'Reprendre des forces', texte: 'Mangez varié, avec du fer : feuilles vertes, haricots, poisson. Continuez les comprimés donnés à la maternité.', article: 'fer' }
      : { sur: 'POUR VOUS', titre: 'Si vous allaitez', texte: 'Buvez à votre soif, et un peu plus. Ajoutez une collation par jour. Continuez les comprimés de fer donnés à la maternité.', article: 'allaitement-exclusif' };
  }
  if (c.situation === 'perte') return { sur: 'POUR VOUS', titre: 'Reprendre des forces', texte: 'Des repas simples et réguliers suffisent. Le fer aide après des saignements : feuilles vertes, haricots, poisson.', article: 'fer' };
  if (s.n('Flux abondant')) return { sur: 'POUR VOUS', titre: 'Du fer après un flux abondant', texte: 'Feuilles vertes bien cuites, haricots et poisson, avec un fruit pour mieux absorber le fer.', article: 'fer' };
  if (c.analyse.enCours) return { sur: 'POUR VOUS', titre: 'Pendant vos règles', texte: 'Le fer et l’eau aident contre la fatigue. Une boisson chaude peut aussi soulager.', article: 'fer' };
  if (c.situation === 'conception') return { sur: 'POUR VOUS', titre: 'Avant une grossesse', texte: 'Mangez varié et demandez l’acide folique au centre de santé : il se prend avant la grossesse. Évitez l’alcool et le tabac.', article: 'aliments-eviter' };
  if (c.etape === 'transition') return { sur: 'POUR VOUS', titre: 'Garder des os solides', texte: 'Pensez au calcium chaque jour : lait ou yaourt, petits poissons avec arêtes, feuilles vertes.' };
  return { sur: 'POUR VOUS', titre: 'Une assiette variée', texte: 'Un féculent, des haricots ou du poisson, des légumes et un fruit : c’est une bonne base chaque jour.', article: 'folong' };
}
