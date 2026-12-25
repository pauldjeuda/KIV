// Contraception : effet sur les prévisions et rappels. Kiva ne conseille aucune méthode et ne calcule aucun délai médical :
// la date de la prochaine injection ou du remplacement est celle écrite sur la carte de la personne.
import { gap, plus } from './periods';

export type Methode = 'pilule' | 'patch' | 'injection' | 'implant' | 'sterilet-hormonal' | 'sterilet-cuivre' | 'preservatif' | 'autre';
/** '21+7' : 21 jours puis 7 jours de pause ; '24+4' ; 'continu' : sans pause */
export type Rythme = '21+7' | '24+4' | 'continu';
export type Contraception = { methode: Methode; /** premier jour de la plaquette en cours, ou début de la méthode */ debut: string; rythme?: Rythme; /** prochaine injection, ou remplacement */ prochain?: string };

export const METHODES: [Methode, string][] = [
  ['pilule', 'Pilule'], ['patch', 'Patch ou anneau'], ['injection', 'Injection'], ['implant', 'Implant'],
  ['sterilet-hormonal', 'Stérilet hormonal'], ['sterilet-cuivre', 'Stérilet au cuivre'], ['preservatif', 'Préservatif'], ['autre', 'Autre ou aucune'],
];
export const nomMethode = (m: Methode) => METHODES.find(([k]) => k === m)![1];

/** Méthodes qui modifient ou arrêtent les règles : ni fertilité, ni ovulation, ni retard. */
export const hormonale = (c: Contraception | null | undefined) => !!c && ['pilule', 'patch', 'injection', 'implant', 'sterilet-hormonal'].includes(c.methode);
/** Méthodes avec une pause : les saignements arrivent pendant la pause. */
export const avecPause = (c: Contraception | null | undefined) => !!c && (c.methode === 'pilule' || c.methode === 'patch') && !!c.rythme && c.rythme !== 'continu';

/** Prochaine pause (ou pause en cours) : premier et dernier jour. Une plaquette dure 28 jours. */
export function prochainePause(c: Contraception, today: string): [string, string] | null {
  if (!avecPause(c)) return null;
  const [actifs] = c.rythme === '24+4' ? [24] : [21];
  const n = Math.max(0, Math.floor(gap(today, c.debut) / 28));
  const debut = plus(c.debut, n * 28);
  return [plus(debut, actifs), plus(debut, 27)];
}

export const ID_CONTRACEPTION = { quotidien: 6, date: 7, dateVeille: 8 } as const;
/** Jours de préavis avant la prochaine injection ou le remplacement d'un implant ou d'un stérilet. */
export const preavis = (m: Methode) => (m === 'injection' ? 3 : 30);
/** Rappels discrets : tous les jours pour la pilule, puis avant et le jour de la date notée pour les autres. */
export function rappelsContraception(c: Contraception | null, today: string): { id: number; at?: string; daily?: { hour: number; minute: number } }[] {
  if (!c) return [];
  if (c.methode === 'pilule') return [{ id: ID_CONTRACEPTION.quotidien, daily: { hour: 20, minute: 30 } }];
  if (!c.prochain) return [];
  const out: { id: number; at: string }[] = [];
  const avant = plus(c.prochain, -preavis(c.methode));
  if (avant > today) out.push({ id: ID_CONTRACEPTION.dateVeille, at: `${avant}T09:00` });
  if (c.prochain > today) out.push({ id: ID_CONTRACEPTION.date, at: `${c.prochain}T09:00` });
  return out;
}
