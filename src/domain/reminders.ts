// Rappels : calcul pur de ce qu'il faut programmer. Textes discrets : aucun détail de santé sur l'écran verrouillé.
import { plus } from './periods';
import type { Analysis } from './cycle';

export type Flags = { regles: boolean; humeur: boolean; eau: boolean };
export type Planned = { id: number; title: string; body: string; /** date et heure locales AAAA-MM-JJTHH:mm (une seule fois) */ at?: string; /** tous les jours à cette heure */ daily?: { hour: number; minute: number } };

export const ID = { regles: 1, humeur: 2, eau: 3 } as const; // l'eau utilise 3, 4 et 5
const TITLE = 'Kiva';

export function planReminders(f: Flags, an: Analysis, today: string, hhmmNow: string): Planned[] {
  const out: Planned[] = [];
  if (f.regles && an.nextStart && an.etat !== 'retard' && an.etat !== 'absence') {
    const day = plus(an.nextStart, -2);
    if (day > today || (day === today && hhmmNow < '09:00')) out.push({ id: ID.regles, title: TITLE, body: 'Un rappel pour vous. Ouvrez Kiva quand vous voulez.', at: `${day}T09:00` });
  }
  if (f.humeur) out.push({ id: ID.humeur, title: TITLE, body: 'Un petit moment pour vous ce soir ?', daily: { hour: 20, minute: 0 } });
  if (f.eau) [9, 13, 17].forEach((h, i) => out.push({ id: ID.eau + i, title: TITLE, body: 'Un verre d’eau ?', daily: { hour: h, minute: 0 } }));
  return out;
}

export const KEYS = { regles: 'rappel:Mes prochaines règles', humeur: 'rappel:Noter mon humeur', eau: 'rappel:Boire de l’eau', rdv: 'rappel:Rendez-vous médicaux', vaccins: 'rappel:Vaccins du bébé', contraception: 'rappel:Ma contraception', grossesse: 'rappel:Ma grossesse', suites: 'rappel:Mes visites après la naissance', complements: 'rappel:Mes compléments', fertiles: 'rappel:Mes jours fertiles', bilan: 'rappel:Mon point du mois' } as const;
export const flagsOf = (r: Record<string, boolean>): Flags => ({ regles: !!r[KEYS.regles], humeur: !!r[KEYS.humeur], eau: !!r[KEYS.eau] });

/** Rendez-vous notés dans « Mon suivi » : la veille à 18 h, ou le matin même à 7 h si la veille est passée. Numéros 200 à 219, les 20 prochains. */
export const ID_RDV = 200, MAX_RDV = 20;
export function rappelsRdv(rdv: { date: string; fait: boolean }[], maintenant: string): { id: number; at: string }[] {
  return rdv.filter((r) => !r.fait).map((r) => [`${plus(r.date, -1)}T18:00`, `${r.date}T07:00`].find((at) => at > maintenant)).filter((x): x is string => !!x).sort().slice(0, MAX_RDV).map((at, i) => ({ id: ID_RDV + i, at }));
}
