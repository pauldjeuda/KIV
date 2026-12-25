// Ce que l'accueil dit du cycle : l'anneau (trois lignes) et la carte. Calcul pur, sans affichage.
import type { Analysis } from './cycle';
import { cycleDayOf, phaseOf } from './cycle';
import { gap } from './periods';
import { UN_AN } from './seuils';

export type Resume = { anneau: [string, string, string]; carte: [string, string, string] };
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const jourMois = (iso: string) => `${Number(iso.slice(8, 10))} ${MOIS[Number(iso.slice(5, 7)) - 1]}`;
export const nJours = (n: number) => `${n} ${n > 1 ? 'jours' : 'jour'}`;

export function resumeCycle(an: Analysis, today: string): Resume {
  const vide = (note: string, titre: string, texte: string): Resume => ({ anneau: ['Prochaines règles', '—', note], carte: ['VOTRE CYCLE', titre, texte] });
  if (an.bloque === 'grossesse') return vide('suivi en pause', 'Suivi du cycle en pause', 'Une grossesse est en cours dans Kiva : aucune règle n’est prévue.');
  if (an.bloque === 'naissance') return vide('pas encore', 'Pas encore de prévision', 'Après un accouchement, chacune retrouve ses règles à son rythme. Une grossesse est possible même avant leur retour.');
  if (an.bloque === 'perte') return vide('pas encore', 'Pas encore de prévision', 'Les prévisions reprendront quand vos règles seront revenues et que vous les aurez notées.');
  if (an.bloque === 'hormones') return vide('selon la méthode', 'Votre contraception', 'Avec cette méthode, les règles peuvent changer, s’espacer ou s’arrêter. Kiva n’affiche ni retard ni jours fertiles.');
  const d = cycleDayOf(an, today);
  if (!an.fenetre) return vide('notez vos règles', 'Pas encore de prévision', 'Notez le premier jour de vos dernières règles.');
  const jour = d ? `JOUR ${d} DU CYCLE` : 'VOTRE CYCLE';
  if (an.enCours) {
    const { jour: j, restants } = an.enCours;
    return { anneau: ['Vos règles', `jour ${j}`, restants ? `encore ${nJours(restants)} environ` : 'touchent à leur fin'], carte: [jour, 'Phase menstruelle', 'Reposez-vous si besoin, hydratez-vous.'] };
  }
  const [a, b] = an.fenetre;
  if (an.etat === 'absence') {
    if (gap(today, an.lastStart!) >= UN_AN) return vide('à préciser', 'Plus d’un an sans règles notées', 'Un professionnel de santé peut faire le point avec vous.');
    return vide('à préciser', 'Plus de 90 jours sans règles notées', 'Plusieurs raisons sont possibles : grossesse, allaitement, contraception, âge, fatigue ou stress.');
  }
  if (an.etat === 'retard') return {
    anneau: ['Règles en retard', nJours(an.delayDays), 'de retard'],
    carte: [jour, `Retard de ${nJours(an.delayDays)}`, `${an.consultAdvice ? 'Le retard dépasse 7 jours : vous pouvez en parler à un professionnel de santé.' : 'Un retard peut avoir plusieurs causes. Les dates restent des estimations.'}\nSi une grossesse est possible, un test peut vous éclairer.`],
  };
  const oubli = an.missingHint ? '\nDes règles ont-elles été oubliées ? Vous pouvez les ajouter dans le calendrier.' : '';
  const entre = `Règles attendues entre le ${jourMois(a)} et le ${jourMois(b)}.`;
  const ph = d ? phaseOf(an, d) : { nom: 'Votre cycle', texte: '' };
  if (an.etat === 'attendues') return { anneau: ['Règles attendues', 'ces jours-ci', `jusqu’au ${jourMois(b)}`], carte: [jour, 'Règles attendues ces jours-ci', `${entre}${oubli}`] };
  const [x, y] = [gap(a, today), gap(b, today)];
  return { anneau: ['Règles dans', `${x}–${y} jours`, an.isDefault ? 'estimation large' : 'estimation'], carte: [jour, ph.nom, `${entre}${oubli || (ph.texte ? `\n${ph.texte}` : '')}`] };
}
