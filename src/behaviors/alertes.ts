// Ce que Kiva répond juste après une saisie. La saisie est toujours gardée d'abord. TEXTES D'EXEMPLE, NON VALIDÉS. Aucun diagnostic.
import { getState, setState } from '../data/store';
import { iso, today } from '../data/dates';
import { gap } from '../domain/periods';
import { DOULEUR_FORTE, SUITES_NAISSANCE } from '../domain/seuils';
import { alerteSymptomes, alerteTemperature, joursDifficiles, niveauTension, type Alerte } from '../domain/alertes';
import { askChoice } from '../components/prompt';
import type { Router } from './dom';

const EXEMPLE = 'Texte d’exemple, non validé par un professionnel de santé.';
const APPEL = 'Appeler le 118', SIGNES = 'Voir les signes à surveiller', COMPRIS = 'J’ai compris';
/** Enceinte, ou dans les 8 semaines qui suivent un accouchement ou une perte. */
export function suivie(): boolean {
  const st = getState(), t = iso(today()), recent = (d: string | null | undefined) => !!d && gap(t, d) <= SUITES_NAISSANCE;
  return !!st.lmp || recent(st.naissance) || (!!st.perte && st.perte.type !== 'enfant' && recent(st.perte.date));
}
const OU = () => (getState().lmp ? 'Allez maintenant à la maternité ou au centre de santé le plus proche.' : 'Allez maintenant au centre de santé ou à l’hôpital le plus proche.');
async function urgence(titre: string, texte: string, router: Router) {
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
  if (a === 'ventre') return urgence('Cette douleur doit être vue', `Une forte douleur au ventre pendant une grossesse ou dans les semaines qui suivent demande un avis tout de suite. ${OU()}`, router);
  if (a === 'fievre') return urgence('De la fièvre', `Pendant une grossesse et dans les semaines qui suivent, la fièvre doit être vue tout de suite : elle peut venir du paludisme ou d’une infection. ${OU()}`, router);
  if (a === 'douleur') await askChoice({ title: 'Une douleur forte', text: `Vous avez noté une douleur de ${DOULEUR_FORTE} sur 10 ou plus. Si elle est nouvelle, si elle vous empêche de vivre votre journée ou si elle ne passe pas, consultez un professionnel de santé aujourd’hui. Une douleur brutale et très forte est une urgence : appelez le 118.\n\n${EXEMPLE}`, choices: [COMPRIS] });
  return false;
}
/** Une saisie ancienne ne déclenche rien : l'alerte ne vaut que pour aujourd'hui ou hier. */
const recente = (date: string) => gap(iso(today()), date) <= 1;
export const alerterSymptomes = async (date: string, noms: string[], douleur: number | null, router: Router) => (recente(date) ? repondre(alerteSymptomes(noms, douleur, suivie()), router) : false);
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
