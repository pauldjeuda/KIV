// Carnet de santé du bébé : calendrier de vaccination et mesures. Calculs purs (la date du jour est un paramètre).
// Établi d'après le calendrier publié par le PEV du Cameroun (pevcameroon.com) et le programme de lutte contre le paludisme (doses à 6, 7, 9 et 24 mois).
// CALENDRIER D'EXEMPLE, NON VALIDÉ : à comparer au carnet officiel et aux conseils du centre de santé. Dates = estimations.
import { plus } from './periods';

export type Vaccin = { id: string; nom: string; contre: string; /** proposé selon le district ou le centre de santé : jamais présenté comme un retard */ selon?: true };
export type Groupe = { id: string; titre: string; /** jours après la naissance, ou mois si `mois` */ jours?: number; mois?: number; vaccins: Vaccin[] };

export const CALENDRIER: Groupe[] = [
  { id: 'naissance', titre: 'À la naissance', jours: 0, vaccins: [{ id: 'bcg', nom: 'BCG', contre: 'tuberculose' }, { id: 'vpo0', nom: 'Polio orale (dose 0)', contre: 'poliomyélite' }] },
  { id: 's6', titre: '6 semaines', jours: 42, vaccins: [{ id: 'penta1', nom: 'Pentavalent (dose 1)', contre: 'diphtérie, tétanos, coqueluche, hépatite B, Hib' }, { id: 'pcv1', nom: 'Pneumocoque (dose 1)', contre: 'pneumonie, méningite' }, { id: 'vpo1', nom: 'Polio orale (dose 1)', contre: 'poliomyélite' }, { id: 'rota1', nom: 'Rotavirus (dose 1)', contre: 'diarrhées graves' }] },
  { id: 's10', titre: '10 semaines', jours: 70, vaccins: [{ id: 'penta2', nom: 'Pentavalent (dose 2)', contre: 'diphtérie, tétanos, coqueluche, hépatite B, Hib' }, { id: 'pcv2', nom: 'Pneumocoque (dose 2)', contre: 'pneumonie, méningite' }, { id: 'vpo2', nom: 'Polio orale (dose 2)', contre: 'poliomyélite' }, { id: 'rota2', nom: 'Rotavirus (dose 2)', contre: 'diarrhées graves' }] },
  { id: 's14', titre: '14 semaines', jours: 98, vaccins: [{ id: 'penta3', nom: 'Pentavalent (dose 3)', contre: 'diphtérie, tétanos, coqueluche, hépatite B, Hib' }, { id: 'pcv3', nom: 'Pneumocoque (dose 3)', contre: 'pneumonie, méningite' }, { id: 'vpo3', nom: 'Polio orale (dose 3)', contre: 'poliomyélite' }, { id: 'vpi', nom: 'Polio injectable', contre: 'poliomyélite' }] },
  { id: 'm6', titre: '6 mois', mois: 6, vaccins: [{ id: 'vap1', nom: 'Paludisme (dose 1)', contre: 'paludisme grave', selon: true }, { id: 'vita1', nom: 'Vitamine A', contre: 'manque de vitamine A', selon: true }] },
  { id: 'm7', titre: '7 mois', mois: 7, vaccins: [{ id: 'vap2', nom: 'Paludisme (dose 2)', contre: 'paludisme grave', selon: true }] },
  { id: 'm9', titre: '9 mois', mois: 9, vaccins: [{ id: 'rr1', nom: 'Rougeole-rubéole', contre: 'rougeole, rubéole' }, { id: 'fj', nom: 'Fièvre jaune', contre: 'fièvre jaune' }, { id: 'vpi2', nom: 'Polio injectable (dose 2)', contre: 'poliomyélite' }, { id: 'vap3', nom: 'Paludisme (dose 3)', contre: 'paludisme grave', selon: true }] },
  { id: 'm15', titre: '15 mois', mois: 15, vaccins: [{ id: 'rr2', nom: 'Rougeole-rubéole (dose 2)', contre: 'rougeole, rubéole' }] },
  { id: 'm24', titre: '24 mois', mois: 24, vaccins: [{ id: 'vap4', nom: 'Paludisme (dose 4)', contre: 'paludisme grave', selon: true }] },
];

const addMonths = (iso: string, n: number) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + n, d)); return t.toISOString().slice(0, 10); };
const gapDays = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000);

/** Date prévue d'un groupe de vaccins (estimation). */
export const dateGroupe = (naissance: string, g: Groupe) => (g.mois ? addMonths(naissance, g.mois) : plus(naissance, g.jours ?? 0));

export type Statut = 'fait' | 'partiel' | 'avenir' | 'a-faire' | 'a-rattraper' | /** il ne reste que des doses proposées selon le centre de santé, et la date est passée */ 'selon';
/** « à faire » dès la date prévue ; « à rattraper » deux semaines après. Ne fait aucun jugement : un retard se rattrape presque toujours. */
export function statutGroupe(naissance: string, g: Groupe, faits: Record<string, string>, today: string): Statut {
  const n = g.vaccins.filter((v) => faits[v.id]).length;
  if (n === g.vaccins.length) return 'fait';
  const d = gapDays(today, dateGroupe(naissance, g));
  if (d > 14 && g.vaccins.every((v) => v.selon || faits[v.id])) return 'selon';
  if (n > 0 && d < 0) return 'partiel';
  if (d < 0) return 'avenir';
  return d > 14 ? 'a-rattraper' : 'a-faire';
}

/** Premier groupe pas encore complet, avec sa date prévue. */
export function prochain(naissance: string, faits: Record<string, string>, today: string) {
  for (const g of CALENDRIER) { const s = statutGroupe(naissance, g, faits, today); if (s !== 'fait' && s !== 'selon') return { groupe: g, date: dateGroupe(naissance, g), statut: s }; }
  return null;
}

/** Rappels à programmer : deux jours avant la date prévue de chaque groupe à venir. Texte discret (écran verrouillé). */
export function rappelsVaccins(naissance: string | null, faits: Record<string, string>, today: string): { id: number; at: string }[] {
  if (!naissance) return [];
  const out: { id: number; at: string }[] = [];
  CALENDRIER.forEach((g, i) => {
    if (g.vaccins.every((v) => faits[v.id])) return;
    const jour = plus(dateGroupe(naissance, g), -2);
    if (jour > today) out.push({ id: ID_RAPPEL_VACCIN + i, at: `${jour}T09:00` });
  });
  return out;
}
export const ID_RAPPEL_VACCIN = 10; // 10 à 19 : un numéro par groupe, 10 groupes au plus

export type Mesure = { id: number; date: string; kg: number | null; cm: number | null };
/** Poids en kg (de 0,5 à 30) et taille en cm (de 30 à 130). Accepte la virgule. */
export function lireNombre(s: string, min: number, max: number): number | null {
  const n = Number(s.trim().replace(',', '.'));
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}
export const trierMesures = (m: Mesure[]) => [...m].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
export const fmtKg = (n: number) => `${String(n).replace('.', ',')} kg`;
export const fmtCm = (n: number) => `${String(n).replace('.', ',')} cm`;

export type Visite = { id: number; date: string; motif: string };
