// Tous les seuils de santé utilisés par Kiva, au même endroit. PROPOSITIONS NON VALIDÉES : à faire relire par un professionnel de santé.
// Ils servent à choisir un message ou une question. Ils ne posent aucun diagnostic.

/** Moins de 15 jours après le début des règles : c'est un saignement entre les règles, pas un nouveau cycle. */
export const ECART_ENTRE = 15;
/** Entre 15 et 20 jours : on demande avant de compter un nouveau cycle. */
export const ECART_A_CONFIRMER = 21;
/** Au-delà, on ne se sert plus de l'écart pour les prévisions. */
export const CYCLE_MAX = 120;
/** Cycle habituel chez l'adulte (FIGO) : 24 à 38 jours. Les premières années, il varie davantage. */
export const CYCLE_HABITUEL: [number, number] = [24, 38];
export const CYCLE_DEBUT: [number, number] = [21, 45];
/** Règles qui durent plus de 8 jours : conseil neutre. */
export const REGLES_LONGUES = 8;
/** Plus de 90 jours sans règles : on pose une question au lieu de compter un retard. */
export const ABSENCE = 90;
/** Un an sans règles. */
export const UN_AN = 365;
/** Saignements après l'accouchement : ils ne comptent pas comme des règles pendant 8 semaines (56 jours). */
export const SUITES_NAISSANCE = 56;
/** Avant 4 semaines après la naissance, on ne propose même pas « mes règles sont revenues ». */
export const RETOUR_POSSIBLE = 28;
/** Saignements des deux semaines qui suivent une perte. */
export const SUITES_PERTE = 14;
/** Les premiers jours après le début des dernières règles : ce sont encore ces règles, pas un saignement de grossesse. */
export const REGLES_AVANT_GROSSESSE = 8;
/** Semaines d'aménorrhée : avant 22, une naissance est à vérifier ; avant 37, le bébé est né avant terme ; à partir de 41, on conseille un contrôle. */
export const NAISSANCE_MIN = 22 * 7;
export const PREMATURE = 37 * 7;
export const TERME_DEPASSE = 41;
/** Douleur notée sur 10 : à partir de 7 pendant une grossesse ou ses suites, de 8 sinon, on conseille un avis. */
export const DOULEUR_FORTE_SUIVIE = 7;
export const DOULEUR_FORTE = 8;
export const FIEVRE = 38;
/** Tension (mmHg) : 140/90 un avis le jour même ; 160/110 tout de suite. */
export const TENSION_HAUTE: [number, number] = [140, 90];
export const TENSION_TRES_HAUTE: [number, number] = [160, 110];
/** Le suivi des mouvements est proposé à partir de 24 semaines. */
export const MOUVEMENTS_DES = 24;
/** Contacts de suivi conseillés par l'OMS (2016), en semaines. */
export const CONTACTS_OMS = [12, 20, 26, 30, 34, 36, 38, 40];
/** Traitement préventif du paludisme (SP) : à partir de 13 semaines, avec au moins un mois (28 jours) entre deux doses. */
export const TPI_DES = 13;
export const TPI_ECART = 28;
/** Contractions sur la dernière heure : régulières toutes les 5 minutes, d'au moins 45 secondes ; avant terme, 4 suffisent pour consulter. */
export const CONTRACTIONS = { ecart: 5, duree: 45, nombre: 6, avantTerme: 4 };
