// Quelles lectures proposer, et pourquoi. Calcul pur : la situation et les saisies entrent, une liste d'articles sort.
// Kiva explique toujours son choix. Aucune donnée ne quitte le téléphone. Aucun diagnostic.
import type { Entry } from '../data/db/types';
import type { Analysis, Etape } from './cycle';
import { gap } from './periods';

export type Situation = 'cycle' | 'conception' | 'grossesse' | 'enfant' | 'perte';
export type Contexte = {
  jour: string; situation: Situation; analyse: Analysis; entries: Entry[];
  semaine: number | null; bebes: number | null;
  /** âge de l'enfant affiché, en jours */ ageEnfant: number | null;
  etape: Etape | null; contraception: boolean; allaitement: 'complet' | 'partiel' | 'non' | null; masquerBebe: boolean;
};
export type Reco = { id: string; raison: string };

/** Ce que disent les saisies des 14 derniers jours. */
export function signaux(entries: Entry[], jour: string) {
  const recents = entries.filter((e) => { const d = gap(jour, e.date); return d >= 0 && d < 14; });
  const jours = new Map<string, Set<string>>();
  let douleur = 0; const sommeil: number[] = [];
  for (const e of recents) {
    if (e.kind === 'symptomes' || e.kind === 'humeur') for (const n of e.detail.split('·')[0].split(',').map((x) => x.trim()).filter(Boolean)) jours.set(n, (jours.get(n) ?? new Set()).add(e.date));
    if (e.kind === 'regles' && /abondant/i.test(e.flux ?? e.detail)) jours.set('Flux abondant', (jours.get('Flux abondant') ?? new Set()).add(e.date));
    const p = /douleur (\d+)\/10/.exec(e.detail); if (p) douleur = Math.max(douleur, Number(p[1]));
    const s = /sommeil (\d+) h(?: (\d+))?/.exec(e.detail); if (s) sommeil.push(Number(s[1]) * 60 + Number(s[2] ?? 0));
  }
  return { n: (nom: string) => jours.get(nom)?.size ?? 0, douleur, sommeil: sommeil.length ? Math.round(sommeil.reduce((a, b) => a + b, 0) / sommeil.length) : null };
}

const NOTE = (quoi: string) => `Parce que vous avez noté ${quoi}`;
/** Lectures dans l'ordre d'importance, sans doublon. */
export function recommander(c: Contexte, combien = 5): Reco[] {
  const s = signaux(c.entries, c.jour), out: Reco[] = [];
  const enceinte = c.situation === 'grossesse', enfant = c.situation === 'enfant', perte = c.situation === 'perte';
  const ajoute = (raison: string, ...ids: string[]) => ids.forEach((id) => out.push({ id, raison }));
  // 1. ce que la personne vient de noter
  if (s.n('Triste') + s.n('Anxieuse') + s.n('Sensible') >= 2) ajoute(NOTE('des jours difficiles'), 'moral', 'respiration');
  if (s.n('Maux de tête')) ajoute(NOTE('des maux de tête'), ...(enceinte || enfant ? ['tension-grossesse'] : ['hydratation']));
  if (s.n('Visage ou mains gonflés') || s.n('Vue trouble')) ajoute(NOTE('un signe à surveiller'), 'tension-grossesse');
  if (s.n('Vomissements')) ajoute(NOTE('des vomissements'), 'nausees');
  if (s.n('Contractions')) ajoute(NOTE('des contractions'), 'plan-naissance');
  if (s.n('Vertiges')) ajoute(NOTE('des vertiges'), enceinte ? 'anemie-grossesse' : 'fer');
  if (s.n('Flux abondant') && !enceinte) ajoute(NOTE('un flux abondant'), 'regles-abondantes', 'fer');
  if (s.n('Crampes') && !enceinte && !perte && !enfant) ajoute(NOTE('des crampes'), 'regles-douleurs');
  if (s.n('Insomnie') || (s.sommeil !== null && s.sommeil < 360)) ajoute(s.n('Insomnie') ? NOTE('des insomnies') : 'Parce que vos nuits notées sont courtes', 'sommeil');
  if (s.n('Fatigue') || s.n('Fatiguée')) ajoute(NOTE('de la fatigue'), ...(enceinte ? ['anemie-grossesse'] : ['folong', 'fer']));
  if (!enceinte && !enfant && !perte && (s.n('Seins sensibles') || s.n('Ballonnements') || s.n('Irritée'))) ajoute(NOTE('des signes d’avant les règles'), 'spm');
  if (s.n('Appétit')) ajoute(NOTE('un changement d’appétit'), enceinte ? 'manger-enceinte' : 'hydratation');
  if (s.n('Bouffées de chaleur') || s.n('Sueurs la nuit')) ajoute(NOTE('des bouffées de chaleur ou des sueurs'), 'transition', 'sommeil');
  // 2. le moment de vie
  if (enceinte) {
    const w = c.semaine;
    if ((c.bebes ?? 1) > 1) ajoute('Pour votre grossesse multiple', 'jumeaux');
    if (w === null) ajoute('Pour votre grossesse', 'cpn', 'manger-enceinte', 'paludisme-grossesse', 'aliments-eviter');
    else {
      const r = `Pour votre semaine ${w}`;
      if (w < 14) ajoute(r, 'cpn', 'nausees', 'depistages-grossesse', 'aliments-eviter', 'manger-enceinte');
      else if (w < 20) ajoute(r, 'paludisme-grossesse', 'anemie-grossesse', 'manger-enceinte', 'suivi-grossesse', 'eau-propre');
      else if (w < 28) ajoute(r, 'mouvements', 'jambes-lourdes', 'paludisme-grossesse', 'tension-grossesse', 'anemie-grossesse');
      else if (w < 36) ajoute(r, 'plan-naissance', 'mouvements', 'tension-grossesse', 'valise', 'sommeil');
      else ajoute(r, 'valise', 'plan-naissance', 'mouvements', 'allaitement', 'kangourou');
    }
  } else if (enfant) {
    const j = c.ageEnfant;
    const lait = c.allaitement === 'non' ? [] : ['allaitement-exclusif'];
    if (j === null) ajoute('Après l’accouchement', 'apres-accouchement', 'vaccins-bebe', 'bebe-signes', 'moral');
    else if (j < 30) ajoute('Pour les premières semaines', 'cordon', 'bebe-signes', ...(c.allaitement === 'non' ? [] : ['allaitement']), 'apres-accouchement', 'kangourou', 'sommeil-enfant');
    else if (j < 152) ajoute('Pour l’âge de votre enfant', ...lait, 'sommeil-enfant', 'vaccins-bebe', 'fievre-bebe', 'eveil');
    else if (j < 365) ajoute('Pour l’âge de votre enfant', 'diversification', 'eveil', 'vaccins-bebe', 'eau-propre', 'fievre-bebe');
    else ajoute('Pour l’âge de votre enfant', 'repas-enfant', 'eveil', 'sommeil-enfant', 'fievre-bebe', 'eau-propre');
    ajoute('Pour vous', 'contraception');
  } else if (perte) ajoute('Pour prendre soin de vous', 'moral', 'sommeil', 'respiration', 'fer', 'perte-grossesse');
  else {
    const a = c.analyse;
    if (c.etape === 'debut') ajoute('Pour vos premières années de règles', 'premieres-regles', 'serviettes', 'regles-douleurs');
    if (c.etape === 'transition') ajoute('Pour vos cycles qui changent', 'transition', 'regles-abondantes', 'depistage-col');
    if (c.situation === 'conception') ajoute('Pour votre projet de bébé', 'ovulation', 'aliments-eviter', 'debut-grossesse', 'ist');
    if (a.etat === 'retard' || a.etat === 'absence') ajoute('Parce que vos règles tardent', 'retard', 'debut-grossesse');
    else if (a.enCours) ajoute('Pendant vos règles', 'regles-douleurs', 'folong', 'serviettes');
    else if (a.etat === 'attendues' || (a.daysUntilNext !== null && a.daysUntilNext <= 7)) ajoute('Parce que vos règles approchent', 'spm', 'sommeil', 'serviettes');
    else if (a.fertile && c.jour >= a.fertile[0] && c.jour <= a.fertile[1]) ajoute('Pour ce moment du cycle', 'ovulation', 'contraception');
    if (c.contraception) ajoute('Selon votre contraception', 'contraception', 'ist');
    if (!a.lastStart) ajoute('Pour bien commencer', 'cycle', 'phases-cycle');
  }
  // 3. pour varier : quelques lectures générales, différentes selon le jour
  const general = enceinte ? ['plantes-remedes', 'eau-propre', 'sommeil', 'violences'] : ['sommeil', 'fer', 'respiration', 'phases-cycle', 'hydratation', 'depistage-col', 'ist', 'eau-propre', 'folong'];
  const d = gap(c.jour, '2026-01-01');
  for (let i = 0; i < general.length; i++) ajoute('À découvrir', general[(((d + i) % general.length) + general.length) % general.length]);
  const vus = new Set<string>();
  return out.filter((r) => !((c.masquerBebe || perte) && BEBE.has(r.id)) && !vus.has(r.id) && vus.add(r.id)).slice(0, combien);
}
/** Articles jamais proposés quand la personne a choisi de ne plus voir le contenu sur le bébé. */
export const BEBE = new Set(['debut-grossesse', 'suivi-grossesse', 'valise', 'allaitement', 'bebe-signes', 'jambes-lourdes', 'cpn', 'paludisme-grossesse', 'nausees', 'anemie-grossesse', 'tension-grossesse', 'plan-naissance', 'mouvements', 'depistages-grossesse', 'manger-enceinte', 'aliments-eviter', 'cordon', 'kangourou', 'vaccins-bebe', 'allaitement-exclusif', 'fievre-bebe', 'apres-accouchement', 'jumeaux', 'diversification', 'eveil', 'sommeil-enfant', 'repas-enfant']);
