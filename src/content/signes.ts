// Signes pour lesquels il faut consulter. TEXTES D'EXEMPLE, NON VALIDÉS par un professionnel de santé.
// Inspirés des signes de danger de l'OMS (grossesse, après l'accouchement, nouveau-né) et de la prise en charge
// intégrée des maladies de l'enfant (PCIME). Kiva ne pose aucun diagnostic : un seul signe suffit pour consulter.
// Urgences au Cameroun : pompiers 118, police 117, gendarmerie 113.
export type Niveau = 'urgent' | 'jour';
export type Signe = { t: string; n: Niveau; appel?: '118' | '117'; bebe?: boolean; plus?: string };
export type Onglet = 'enceinte' | 'apres' | 'autre';

const u = (t: string, extra: Partial<Signe> = {}): Signe => ({ t, n: 'urgent', ...extra });
const j = (t: string, extra: Partial<Signe> = {}): Signe => ({ t, n: 'jour', ...extra });

export const SIGNES: Record<Onglet, Signe[]> = {
  enceinte: [
    u('Saignement par le vagin'),
    u('Perte de liquide en abondance'),
    u('Convulsions (crise)'),
    u('Maux de tête forts ou vue trouble'),
    u('Forte douleur au ventre'),
    u('Gêne pour respirer ou douleur à la poitrine'),
    u('Le bébé ne bouge plus ou bouge nettement moins'),
    u('Fièvre ou frissons'),
    u('Gonflement soudain du visage ou des mains'),
    u('Malaise, évanouissement ou pâleur extrême'),
    u('Contractions régulières avant 8 mois et demi'),
    j('Vomissements si fréquents que rien ne reste'),
    j('Brûlures en urinant ou envies très fréquentes'),
    j('Douleur ou gonflement d’une seule jambe'),
    j('Pertes inhabituelles, qui sentent mauvais ou qui démangent'),
    j('Démangeaisons fortes, surtout la nuit'),
    j('Crampes répétées dans le bas du ventre'),
    j('Fatigue extrême, vertiges, essoufflement au moindre effort'),
    j('Tristesse ou angoisse qui dure'),
  ],
  apres: [
    u('Saignement très abondant (une serviette trempée en moins d’une heure)'),
    u('Gros caillots ou saignement qui reprend fort'),
    u('Fièvre ou frissons'),
    u('Forte douleur au ventre'),
    u('Maux de tête forts, vue trouble ou convulsions'),
    u('Gêne pour respirer ou douleur à la poitrine'),
    u('Envie de vous faire du mal ou de faire du mal au bébé', { plus: 'Ne restez pas seule : prévenez une personne de confiance maintenant.' }),
    j('Pertes qui sentent mauvais'),
    j('Cicatrice rouge, gonflée, qui coule ou qui s’ouvre'),
    j('Jambe douloureuse, rouge ou gonflée'),
    j('Sein dur, rouge et douloureux'),
    j('Brûlures en urinant ou difficulté à uriner'),
    j('Tristesse, pleurs ou vide qui durent depuis plus de deux semaines'),
    u('Bébé : ne tète plus ou refuse de téter', { bebe: true }),
    u('Bébé : convulsions', { bebe: true }),
    u('Bébé : respire très vite ou le creux sous les côtes se creuse', { bebe: true }),
    u('Bébé : très chaud (fièvre) ou très froid', { bebe: true }),
    u('Bébé : très mou, difficile à réveiller ou ne réagit pas', { bebe: true }),
    u('Bébé : peau ou yeux jaunes le premier jour, ou jaune qui descend jusqu’aux jambes', { bebe: true }),
    u('Bébé : vomit tout ou ventre très gonflé', { bebe: true }),
    j('Bébé : nombril rouge, qui coule ou qui sent mauvais', { bebe: true }),
    j('Bébé : pas d’urine ou pas de selles depuis une journée', { bebe: true }),
    j('Bébé : boutons avec du pus sur la peau', { bebe: true }),
    j('Bébé : yeux collés avec du pus', { bebe: true }),
    j('Bébé : pleure sans arrêt et rien ne le calme', { bebe: true }),
    j('Bébé : jaunisse qui apparaît après le 3e jour', { bebe: true }),
  ],
  autre: [
    u('Règles très abondantes (une serviette trempée chaque heure)'),
    u('Forte douleur au ventre avec un retard de règles'),
    u('Évanouissement ou grande faiblesse'),
    u('Violence ou peur pour votre sécurité', { appel: '117', plus: 'Si vous le pouvez, rejoignez un endroit sûr.' }),
    u('Envie de vous faire du mal', { plus: 'Ne restez pas seule : prévenez une personne de confiance maintenant.' }),
    j('Fièvre avec douleur dans le bas du ventre'),
    j('Saignement après un rapport sexuel'),
    j('Règles absentes depuis plus de trois mois (sans grossesse)'),
    j('Douleurs de règles qui vous empêchent de vivre vos journées'),
    j('Pertes qui sentent mauvais, démangeaisons ou brûlures'),
    j('Douleur ou brûlures en urinant'),
    j('Boule ou changement dans un sein'),
    j('Plaie ou bouton douloureux sur les parties intimes'),
    j('Rapport sans protection récent : peur d’une grossesse ou d’une infection'),
    j('Saignements entre les règles, plusieurs fois'),
  ],
};

export const comptes = () => ({ enceinte: SIGNES.enceinte.length, apres: SIGNES.apres.length, autre: SIGNES.autre.length });

/** Signes à montrer : sans les signes du bébé quand l'application a été réglée pour ne montrer aucun bébé (perte de grossesse). */
export const signesDe = (o: Onglet, masquerBebe: boolean): Signe[] => SIGNES[o].filter((s) => !(masquerBebe && s.bebe));
