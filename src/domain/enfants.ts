// Une fiche par enfant. La fiche affichée reste dans les champs habituels (naissance, vaccins, mesures…) ;
// les autres sont rangées dans `enfants`. Les données déjà enregistrées n'ont donc pas besoin d'être converties.
import type { BabyLog } from './baby';
import type { Mesure, Visite } from './carnet';
import { rappelsVaccins } from './carnet';
import { gap } from './periods';

export type Fiche = { naissance: string | null; vaccins: Record<string, string>; mesures: Mesure[]; visites: Visite[]; bebeLog: BabyLog[]; enfantNom: string; /** terme prévu, si le bébé est né avant 37 semaines */ enfantTerme: string | null; enfantId: number; enfantSexe?: 'f' | 'g' | null };
/** `clos` : le suivi de cet enfant est arrêté ; sa fiche est gardée mais n'est plus proposée. */
export type Enfant = Fiche & { clos?: 'deces' | 'autre' };

export const FICHE_VIDE: Fiche = { naissance: null, vaccins: {}, mesures: [], visites: [], bebeLog: [], enfantNom: '', enfantTerme: null, enfantId: 0, enfantSexe: null };
const CLES = Object.keys(FICHE_VIDE) as (keyof Fiche)[];
export const ficheDe = (s: Fiche): Fiche => Object.fromEntries(CLES.map((k) => [k, s[k] ?? FICHE_VIDE[k]])) as Fiche;
const remplie = (f: Fiche) => !!f.naissance || !!f.mesures.length || !!f.visites.length || !!f.bebeLog.length || !!Object.keys(f.vaccins).length;
export type Etat = Fiche & { enfants: Enfant[] };

/** Fiches qu'on peut encore afficher (sans celles dont le suivi est arrêté). */
export const autresSuivis = (s: Etat) => s.enfants.filter((e) => !e.clos);

/** Range la fiche affichée et ouvre une ou plusieurs fiches neuves (la première est affichée). */
export function nouveauxEnfants(s: Etat, naissance: string, terme: string | null, nombre: number, id: number): Etat {
  const neufs = Array.from({ length: Math.max(1, nombre) }, (_, i): Fiche => ({ ...FICHE_VIDE, naissance, enfantTerme: terme, enfantId: id + i, enfantNom: nombre > 1 ? `Bébé ${i + 1}` : '' }));
  const garde = remplie(s) ? [{ ...ficheDe(s) }] : [];
  return { ...neufs[0], enfants: [...s.enfants, ...garde, ...neufs.slice(1)] };
}
/** Affiche une autre fiche ; celle qui était affichée est rangée. */
export function afficher(s: Etat, id: number): Etat {
  const f = s.enfants.find((e) => e.enfantId === id && !e.clos);
  if (!f) return { ...ficheDe(s), enfants: s.enfants };
  return { ...ficheDe(f), enfants: [...s.enfants.filter((e) => e !== f), ...(remplie(s) ? [ficheDe(s)] : [])] };
}
/** Arrête le suivi de l'enfant affiché. Sa fiche est gardée, fermée ; un autre enfant suivi prend sa place s'il y en a un. */
export function clore(s: Etat, raison: 'deces' | 'autre'): Etat {
  const enfants: Enfant[] = [...s.enfants, ...(remplie(s) ? [{ ...ficheDe(s), clos: raison }] : [])];
  const suivant = enfants.filter((e) => !e.clos).sort((a, b) => (b.naissance ?? '').localeCompare(a.naissance ?? ''))[0];
  return suivant ? { ...ficheDe(suivant), enfants: enfants.filter((e) => e !== suivant) } : { ...FICHE_VIDE, enfants };
}
export const nomEnfant = (f: Fiche) => f.enfantNom || (f.naissance ? `Né le ${f.naissance.slice(8, 10)}/${f.naissance.slice(5, 7)}/${f.naissance.slice(0, 4)}` : 'Mon enfant');

/** Rappels de vaccins de tous les enfants suivis : numéros 10 à 19 pour la fiche affichée, puis 20 à 29, 30 à 39… */
export const MAX_ENFANTS = 8;
export function rappelsEnfants(s: Etat, today: string) {
  return [s as Fiche, ...autresSuivis(s)].slice(0, MAX_ENFANTS).flatMap((f, i) => rappelsVaccins(f.naissance, f.vaccins, today).map((r) => ({ ...r, id: r.id + 10 * i })));
}

/** Bébé né avant terme : âge compté depuis le terme prévu, en semaines (négatif avant le terme). */
export const ageCorrige = (terme: string, today: string) => Math.floor(gap(today, terme) / 7);
