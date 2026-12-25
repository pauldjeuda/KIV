// Suivi de la mère pendant la grossesse : contacts conseillés, doses préventives, contractions. Calculs purs, dates estimées, seuils NON VALIDÉS.
import { gap, mediane, plus } from './periods';
import { CONTACTS_OMS, CONTRACTIONS, TPI_DES, TPI_ECART } from './seuils';

export type Contact = { semaine: number; date: string };
/** Contacts de l'OMS encore à venir et qu'aucun rendez-vous noté ne couvre (à 10 jours près). */
export function contactsConseilles(lmp: string, rdv: { date: string }[], today: string): Contact[] {
  return CONTACTS_OMS.map((semaine) => ({ semaine, date: plus(lmp, semaine * 7) })).filter((c) => c.date >= today && !rdv.some((r) => Math.abs(gap(r.date, c.date)) <= 10));
}
/** Traitement préventif du paludisme : doses notées et première date possible de la suivante. */
export function etatTpi(lmp: string, dates: string[], today: string) {
  const d = [...dates].filter((x) => x >= lmp).sort(), derniere = d.at(-1) ?? null;
  const prochaine = [plus(lmp, TPI_DES * 7), ...(derniere ? [plus(derniere, TPI_ECART)] : [])].sort().at(-1)!;
  return { nombre: d.length, derniere, prochaine, possible: today >= prochaine };
}

export type Contraction = { d: number; f: number };
export type EtatContractions = { nombre: number; /** minutes entre deux débuts */ ecart: number | null; /** secondes */ duree: number | null; avis: 'trop-tot' | 'partir' | 'surveiller' | null };
/** Regarde la dernière heure. Avant 37 semaines, des contractions régulières demandent toujours un avis. */
export function analyserContractions(liste: Contraction[], maintenant: number, semaine: number | null): EtatContractions {
  const l = liste.filter((c) => c.f > c.d && maintenant - c.d <= 3_600_000 && c.d <= maintenant).sort((a, b) => a.d - b.d);
  const ecarts = l.slice(1).map((c, i) => (c.d - l[i].d) / 60_000);
  const ecart = ecarts.length ? Math.round(mediane(ecarts.map((x) => Math.round(x * 10))) / 10) : null;
  const duree = l.length ? mediane(l.map((c) => Math.round((c.f - c.d) / 1000))) : null;
  let avis: EtatContractions['avis'] = null;
  if (semaine !== null && semaine < 37 && l.length >= CONTRACTIONS.avantTerme) avis = 'trop-tot';
  else if (l.length >= CONTRACTIONS.nombre && ecart !== null && ecart <= CONTRACTIONS.ecart && duree !== null && duree >= CONTRACTIONS.duree) avis = 'partir';
  else if (l.length >= 2) avis = 'surveiller';
  return { nombre: l.length, ecart, duree, avis };
}
