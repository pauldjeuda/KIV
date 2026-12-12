// Articles embarqués. TEXTES D'EXEMPLE, EN ATTENTE DE RELECTURE MÉDICALE. Aucun diagnostic.
export type Categorie = 'Cycle' | 'Grossesse' | 'Nutrition' | 'Bien-être' | 'Bébé' | 'Santé intime';
export type Article = { id: string; titre: string; cat: Categorie; minutes: number; intro: string; sections: { h: string; p: string }[] };

export const CATEGORIES: Categorie[] = ['Cycle', 'Grossesse', 'Nutrition', 'Bien-être', 'Bébé', 'Santé intime'];

export const ARTICLES: Article[] = [
  { id: 'cycle', titre: 'Comprendre son cycle, simplement', cat: 'Cycle', minutes: 4, intro: 'Le cycle commence le premier jour des règles et se termine la veille des règles suivantes. Sa durée varie d’une femme à l’autre, et parfois d’un mois à l’autre.', sections: [{ h: 'L’ovulation', p: 'C’est le moment où un ovule est libéré. Sa date ne peut être qu’estimée : ne vous y fiez pas pour éviter une grossesse.' }, { h: 'Noter pour mieux voir', p: 'Plus vous notez vos règles, plus les estimations de Kiva sont proches de votre rythme.' }] },
  { id: 'regles-douleurs', titre: 'Règles douloureuses : que faire ?', cat: 'Cycle', minutes: 3, intro: 'Des crampes légères avant ou pendant les règles sont fréquentes.', sections: [{ h: 'Ce qui peut soulager', p: 'La chaleur sur le ventre, le repos, une boisson chaude et un peu de marche douce aident souvent.' }, { h: 'Quand en parler', p: 'Si la douleur vous empêche de vivre vos journées ou s’aggrave, parlez-en à un professionnel de santé.' }] },
  { id: 'retard', titre: 'Un retard de règles', cat: 'Cycle', minutes: 3, intro: 'Un retard peut avoir plusieurs causes : fatigue, stress, changement de rythme, allaitement, grossesse…', sections: [{ h: 'Que faire', p: 'Notez la date dans Kiva. Si le retard dépasse une semaine, vous pouvez en parler à un professionnel de santé.' }] },
  { id: 'debut-grossesse', titre: 'Les premiers signes d’une grossesse', cat: 'Grossesse', minutes: 4, intro: 'Retard de règles, fatigue, nausées, seins sensibles : ces signes ne prouvent rien à eux seuls.', sections: [{ h: 'Confirmer', p: 'Un test ou une consultation permet de savoir. Votre sage-femme vous dira quand commencer le suivi.' }] },
  { id: 'suivi-grossesse', titre: 'Le suivi de grossesse', cat: 'Grossesse', minutes: 5, intro: 'Des rendez-vous réguliers permettent de suivre la grossesse et de préparer la naissance.', sections: [{ h: 'Préparer vos questions', p: 'Notez vos questions dans Kiva avant chaque rendez-vous : on oublie vite une fois sur place.' }, { h: 'Signes à ne pas attendre', p: 'Saignement, fièvre, fortes douleurs, maux de tête avec vue trouble : consultez sans attendre, ou appelez le 118.' }] },
  { id: 'valise', titre: 'Préparer la valise de maternité', cat: 'Grossesse', minutes: 3, intro: 'Préparez-la quelques semaines avant le terme estimé.', sections: [{ h: 'À prévoir', p: 'Carnet de santé, habits du bébé, pagnes propres, serviettes hygiéniques, savon, chargeur, eau et en-cas, argent et transport.' }] },
  { id: 'fer', titre: 'Le fer, pourquoi c’est important', cat: 'Nutrition', minutes: 3, intro: 'Le fer aide le sang à transporter l’oxygène. Un manque donne de la fatigue.', sections: [{ h: 'Où le trouver', p: 'Feuilles vertes bien cuites, haricots, arachides, poisson bien cuit. Des fruits riches en vitamine C aident à l’absorber.' }] },
  { id: 'hydratation', titre: 'Boire assez, simplement', cat: 'Nutrition', minutes: 2, intro: 'Boire de l’eau régulièrement aide la fatigue et les maux de tête.', sections: [{ h: 'Idées simples', p: 'Gardez une bouteille à portée de main et buvez un verre à chaque repas.' }] },
  { id: 'sommeil', titre: 'Mieux dormir', cat: 'Bien-être', minutes: 3, intro: 'Un sommeil de meilleure qualité aide l’humeur et l’énergie.', sections: [{ h: 'Pour s’endormir', p: 'Une heure de coucher régulière, peu d’écran le soir, une chambre calme. Pendant la grossesse, dormir sur le côté avec un coussin aide.' }] },
  { id: 'moral', titre: 'Prendre soin de son moral', cat: 'Bien-être', minutes: 4, intro: 'Se sentir triste ou inquiète certains jours est fréquent, surtout après une naissance.', sections: [{ h: 'Quand demander de l’aide', p: 'Si cela dure ou vous empêche de vivre vos journées, parlez-en à votre sage-femme ou à une personne de confiance. Cela se soigne.' }] },
  { id: 'allaitement', titre: 'Les premiers jours d’allaitement', cat: 'Bébé', minutes: 4, intro: 'Les premières tétées demandent de la patience, pour vous comme pour le bébé.', sections: [{ h: 'Se faire aider', p: 'Une sage-femme peut vérifier la position et rassurer. Notez les tétées dans Kiva pour mieux vous repérer.' }] },
  { id: 'bebe-signes', titre: 'Les signes qui doivent alerter chez le bébé', cat: 'Bébé', minutes: 3, intro: 'Un bébé qui ne tète plus, très mou, qui fait des convulsions ou qui respire mal doit être vu sans attendre.', sections: [{ h: 'En cas de doute', p: 'Allez aux urgences ou appelez le 118.' }] },
  { id: 'hygiene', titre: 'Hygiène intime au quotidien', cat: 'Santé intime', minutes: 3, intro: 'Une toilette simple à l’eau suffit le plus souvent.', sections: [{ h: 'À éviter', p: 'Les produits parfumés ou agressifs peuvent irriter. En cas de démangeaisons, pertes inhabituelles ou douleurs, consultez.' }] },
];

export const NUTRITION: Record<'Fer' | 'Calcium' | 'Hydratation', { t: string; s: string }[]> = {
  Fer: [{ t: 'Feuilles vertes', s: 'Ndolé, folon, zom : bien cuites' }, { t: 'Haricots et arachides', s: 'Fer et protéines' }, { t: 'Poisson bien cuit', s: 'Protéines et bonnes graisses' }, { t: 'Fruits de saison', s: 'Ils aident à absorber le fer' }],
  Calcium: [{ t: 'Lait et yaourt', s: 'Si vous les tolérez' }, { t: 'Petits poissons avec arêtes', s: 'Bien cuits, riches en calcium' }, { t: 'Feuilles vertes', s: 'Une source de calcium aussi' }, { t: 'Arachides et sésame', s: 'En petites quantités' }],
  Hydratation: [{ t: 'Eau', s: 'Un verre à chaque repas' }, { t: 'Soupes et bouillons', s: 'Ils comptent aussi' }, { t: 'Fruits juteux', s: 'Pastèque, orange, ananas' }, { t: 'Limiter les boissons sucrées', s: 'Préférez l’eau' }],
};

export function chercher(q: string, cat: Categorie | null, masquerBebe: boolean): Article[] {
  const n = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const needle = n(q.trim());
  return ARTICLES.filter((a) => {
    if (cat && a.cat !== cat) return false;
    if (masquerBebe && (a.cat === 'Bébé' || a.cat === 'Grossesse')) return false;
    if (!needle) return true;
    return n(`${a.titre} ${a.cat} ${a.intro} ${a.sections.map((s) => s.h + ' ' + s.p).join(' ')}`).includes(needle);
  });
}
