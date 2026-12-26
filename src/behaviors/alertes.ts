// Ce que Kiva répond juste après une saisie. La saisie est toujours gardée d'abord. TEXTES D'EXEMPLE, NON VALIDÉS. Aucun diagnostic.
import { getPregnancy, getState, setState } from '../data/store';
import { iso, today } from '../data/dates';
import { gap } from '../domain/periods';
import { derniereFin, enceinte } from '../domain/situation';
import { DOULEUR_FORTE, DOULEUR_FORTE_SUIVIE, SUITES_NAISSANCE } from '../domain/seuils';
import { alertesSymptomes, alerteTemperature, joursDifficiles, niveauTension, type Alerte } from '../domain/alertes';
import { askChoice } from '../components/prompt';
import type { Router } from './dom';

const EXEMPLE = 'Texte d’exemple, non validé par un professionnel de santé.';
const APPEL = 'Appeler le 118', SIGNES = 'Voir les signes à surveiller', COMPRIS = 'J’ai compris';
/** Enceinte, ou dans les 8 semaines qui suivent un accouchement ou une perte. */
export function suivie(): boolean {
  const st = getState(), f = derniereFin(st); // compte aussi un enfant dont la fiche n'est pas affichée, ou dont le suivi est arrêté
  return enceinte(st) || (!!f && gap(iso(today()), f.date) <= SUITES_NAISSANCE);
}
const OU = () => (enceinte(getState()) ? 'Allez maintenant à la maternité ou au centre de santé le plus proche.' : 'Allez maintenant au centre de santé ou à l’hôpital le plus proche.');
let vue = false; // une urgence vient d'être montrée : on n'ajoute plus de questions derrière
async function urgence(titre: string, texte: string, router: Router) {
  vue = true;
  const c = await askChoice({ title: titre, text: `${texte} Si vous ne pouvez pas vous déplacer ou si cela s’aggrave, appelez le 118.\n\n${EXEMPLE}`, choices: [APPEL, SIGNES, COMPRIS] });
  if (c === APPEL) window.location.href = 'tel:118';
  if (c === SIGNES) { router.push('/aide/signes', 'forward'); return true; }
  return false;
}
const tete = (router: Router) => urgence('Ce mal de tête doit être vu', `Pendant une grossesse et dans les semaines qui suivent, un mal de tête fort, ou avec une vue trouble ou un gonflement, peut venir de la tension. ${OU()}`, router);

/** Renvoie vrai si un autre écran a été ouvert. */
async function repondre(a: Alerte, router: Router): Promise<boolean> {
  if (a === 'tete') return tete(router);
  if (a === 'question-tete') {
    const c = await askChoice({ title: 'Avec ce mal de tête', text: 'Avez-vous aussi la vue trouble, le visage ou les mains gonflés, ou une douleur en haut du ventre ?', choices: ['Oui', 'Non'] });
    if (c === 'Oui') return tete(router);
    if (c === 'Non') await askChoice({ title: 'À surveiller', text: `Reposez-vous et buvez de l’eau. Si le mal de tête devient fort, dure ou revient, faites prendre votre tension aujourd’hui.\n\n${EXEMPLE}`, choices: [COMPRIS] });
    return false;
  }
  if (a === 'tension') return urgence('Ce signe doit être vu', `Une vue trouble ou un gonflement du visage ou des mains peut venir de la tension, pendant une grossesse et dans les semaines qui suivent. ${OU()}`, router);
  if (a === 'eaux') return urgence('Une perte de liquide', `Vous avez peut-être perdu les eaux. Même sans douleur, il faut un contrôle. ${OU()}`, router);
  if (a === 'trop-tot') return urgence('Des contractions avant le terme', `Avant 37 semaines, des contractions qui reviennent doivent être vues sans attendre. ${OU()}`, router);
  if (a === 'travail') {
    const c = await askChoice({ title: 'Des contractions', text: `Vous pouvez les chronométrer pour voir si elles se rapprochent. Si vous perdez du liquide ou du sang, ou si le bébé bouge moins, allez à la maternité maintenant.\n\n${EXEMPLE}`, choices: ['Chronométrer', COMPRIS] });
    if (c === 'Chronométrer') { router.push('/grossesse/contractions', 'forward'); return true; }
    return false;
  }
  if (a === 'question-ventre') {
    const c = await askChoice({ title: 'Avec ces crampes', text: 'Reviennent-elles de façon régulière, sont-elles fortes, ou avez-vous des pertes de sang ou de liquide ?', choices: ['Oui', 'Non'] });
    if (c === 'Oui') return urgence('Cette douleur doit être vue', `Une forte douleur au ventre pendant une grossesse ou dans les semaines qui suivent demande un avis tout de suite. ${OU()}`, router);
    if (c === 'Non') await askChoice({ title: 'À surveiller', text: `De petites tensions sont fréquentes. Reposez-vous. Si elles se répètent, durent ou deviennent fortes, consultez aujourd’hui.\n\n${EXEMPLE}`, choices: [COMPRIS] });
    return false;
  }
  if (a === 'question-vomi') {
    const c = await askChoice({ title: 'Avec ces vomissements', text: 'Arrivez-vous à garder de l’eau ?', choices: ['Oui', 'Non'] });
    if (c === 'Non') return urgence('Vous risquez de manquer d’eau', `Quand rien ne reste, il faut être vue aujourd’hui. ${OU()}`, router);
    return false;
  }
  if (a === 'jour') { await askChoice({ title: 'À montrer aujourd’hui', text: `Ce signe peut venir d’une infection, qui se soigne bien quand elle est prise tôt. Consultez un professionnel de santé aujourd’hui. Avec de la fièvre ou une forte douleur, n’attendez pas.\n\n${EXEMPLE}`, choices: [COMPRIS] }); return false; }
  if (a === 'vertiges') { await askChoice({ title: 'Avec ces vertiges', text: `Allongez-vous sur le côté et buvez de l’eau. Si vous vous évanouissez, si vous saignez, si votre cœur bat très vite ou si cela revient, faites-vous examiner aujourd’hui.\n\n${EXEMPLE}`, choices: [COMPRIS] }); return false; }
  if (a === 'ventre') return urgence('Cette douleur doit être vue', `Une forte douleur au ventre pendant une grossesse ou dans les semaines qui suivent demande un avis tout de suite. ${OU()}`, router);
  if (a === 'fievre') return urgence('De la fièvre', `Pendant une grossesse et dans les semaines qui suivent, la fièvre doit être vue tout de suite : elle peut venir du paludisme ou d’une infection. ${OU()}`, router);
  if (a === 'douleur') await askChoice({ title: 'Une douleur forte', text: `Vous avez noté une douleur de ${suivie() ? DOULEUR_FORTE_SUIVIE : DOULEUR_FORTE} sur 10 ou plus. Si elle est nouvelle, si elle vous empêche de vivre votre journée ou si elle ne passe pas, consultez un professionnel de santé aujourd’hui. Une douleur brutale et très forte est une urgence : appelez le 118.\n\n${EXEMPLE}`, choices: [COMPRIS] });
  return false;
}
/** Une saisie ancienne ne déclenche rien : l'alerte ne vaut que pour aujourd'hui ou hier. */
const recente = (date: string) => gap(iso(today()), date) <= 1;
export async function alerterSymptomes(date: string, noms: string[], douleur: number | null, router: Router): Promise<boolean> {
  if (!recente(date)) return false;
  vue = false;
  for (const a of alertesSymptomes(noms, douleur, suivie(), enceinte(getState()), getPregnancy()?.weeks ?? null)) { if (await repondre(a, router)) return true; if (vue) break; }
  return false;
}
export const alerterTemperature = async (date: string, n: number, router: Router) => (recente(date) ? repondre(alerteTemperature(n, suivie()), router) : false);
export async function alerterTension(sys: number, dia: number, router: Router): Promise<boolean> {
  const n = niveauTension(sys, dia);
  if (n === 'tres-haute') return urgence('Tension très haute', `Vous avez noté ${sys}/${dia}. ${OU()}`, router);
  if (n === 'haute') await askChoice({ title: 'Tension haute', text: `Vous avez noté ${sys}/${dia}. Faites-la contrôler aujourd’hui par un professionnel de santé. Avec un mal de tête fort, la vue trouble ou un gonflement du visage, appelez le 118.\n\n${EXEMPLE}`, choices: [COMPRIS] });
  return false;
}
/** Plusieurs jours difficiles de suite : on propose de l'aide, une fois par semaine au plus. */
export async function proposerAide(router: Router): Promise<boolean> {
  const st = getState(), t = iso(today());
  if ((st.aideProposee && gap(t, st.aideProposee) < 7) || !joursDifficiles(st.entries, st.moral, t)) return false;
  setState({ aideProposee: t });
  const c = await askChoice({ title: 'Plusieurs jours difficiles', text: 'Vous avez noté plusieurs fois de la tristesse ou de l’inquiétude. Vous n’avez pas à rester seule : voulez-vous voir de l’aide ?', choices: ['Voir l’aide', 'Plus tard'] });
  if (c === 'Voir l’aide') { router.push('/aide/soutien', 'forward'); return true; }
  return false;
}
