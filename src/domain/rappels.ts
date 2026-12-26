// Tous les rappels de Kiva, en calcul pur. Ils sont programmés SUR LE TÉLÉPHONE : aucun ne passe par Firebase.
// Les textes ne disent rien de la santé : l'écran verrouillé peut être lu par quelqu'un d'autre. Dates et délais : EXEMPLES NON VALIDÉS.
import { CALENDRIER, dateGroupe } from './carnet';
import { rappelsContraception, type Contraception } from './contraception';
import type { Analysis, Etape } from './cycle';
import { autresSuivis, rappelsEnfants, type Etat as EtatEnfants, type Fiche } from './enfants';
import { gap, plus } from './periods';
import { flagsOf, KEYS, planReminders, rappelsRdv, type Planned } from './reminders';
import { contactsConseilles, etatTpi } from './soins';

export type EtatRappels = EtatEnfants & {
  mode: string; lmp: string | null; etape: Etape | null; rappels: Record<string, boolean>; heures: Record<string, string>;
  rdv: { date: string; fait: boolean }[]; visites: { date: string }[]; contraception: Contraception | null; soinsMere: { date: string; type: string }[];
};
export const HEURES: Record<string, string> = { [KEYS.contraception]: '20:30', [KEYS.complements]: '19:00', [KEYS.humeur]: '20:00' };
export const heureDe = (h: Record<string, string>, cle: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(h[cle] ?? '') ? h[cle] : HEURES[cle]);
/** L'iPhone garde 64 notifications en attente au plus : on garde les plus proches. */
export const MAX_RAPPELS = 60;
/** Vaccin ou rendez-vous non coché : on le redit après ces nombres de jours, puis plus rien. */
export const SUITE_VACCIN = [7, 21], SUITE_RDV = 2;
/** Visites de la mère après la naissance (OMS : jour 3, jours 7 à 14, 6 semaines) : jours où prévenir. */
export const VISITES_MERE = [3, 7, 39];
const VAGUE = 'Un rappel pour vous. Ouvrez Kiva quand vous voulez.', RDV = 'Un rendez-vous approche. Ouvrez Kiva quand vous voulez.';

export function planifier(s: EtatRappels, an: Analysis, today: string, hhmm: string): Planned[] {
  const on = (k: string) => !!s.rappels[k], maintenant = `${today}T${hhmm}`;
  const dates: { at: string; body: string }[] = [], jours: Planned[] = [];
  const le = (jour: string, body = VAGUE, h = '10:00') => { const at = `${jour}T${h}`; if (at > maintenant) dates.push({ at, body }); };
  const chaque = (cle: string, body = VAGUE) => { const [hour, minute] = heureDe(s.heures, cle).split(':').map(Number); jours.push({ id: 0, title: '', body, daily: { hour, minute } }); };

  for (const p of planReminders({ ...flagsOf(s.rappels), humeur: false }, an, today, hhmm)) if (p.at) dates.push({ at: p.at, body: p.body }); else jours.push(p);
  if (on(KEYS.humeur)) chaque(KEYS.humeur, 'Un petit moment pour vous ce soir ?');
  if (on(KEYS.contraception) && s.mode !== 'grossesse' && !s.lmp) for (const c of rappelsContraception(s.contraception, today)) if (c.daily) chaque(KEYS.contraception); else dates.push({ at: c.at!, body: VAGUE });

  if (on(KEYS.rdv)) {
    for (const r of rappelsRdv([...s.rdv, ...[s as Fiche, ...autresSuivis(s)].flatMap((f) => f.visites).map((v) => ({ date: v.date, fait: false }))], maintenant)) dates.push({ at: r.at, body: RDV });
    for (const r of s.rdv) if (!r.fait) le(plus(r.date, SUITE_RDV)); // « l'avez-vous fait ? » : une seule fois
  }
  if (on(KEYS.vaccins)) {
    for (const v of rappelsEnfants(s, today)) dates.push({ at: v.at, body: RDV });
    for (const f of [s as Fiche, ...autresSuivis(s)]) if (f.naissance) for (const g of CALENDRIER)
      if (!g.vaccins.every((v) => v.selon || f.vaccins[v.id])) for (const n of SUITE_VACCIN) le(plus(dateGroupe(f.naissance, g), n));
  }
  if (on(KEYS.grossesse) && s.mode === 'grossesse' && s.lmp) {
    const c = contactsConseilles(s.lmp, s.rdv, today).map((x) => plus(x.date, -3));
    c.forEach((d) => le(d));
    const tpi = etatTpi(s.lmp, s.soinsMere.filter((x) => x.type === 'tpi').map((x) => x.date), today).prochaine;
    if (tpi < plus(s.lmp, 280) && !c.some((d) => Math.abs(gap(d, tpi)) <= 7)) le(tpi);
    le(plus(s.lmp, 32 * 7)); // préparer la naissance
  }
  if (on(KEYS.suites)) for (const f of [s as Fiche, ...autresSuivis(s)]) if (f.naissance) for (const n of VISITES_MERE) le(plus(f.naissance, n));
  if (on(KEYS.complements) && (s.mode === 'grossesse' || s.mode === 'conception')) chaque(KEYS.complements);
  if (on(KEYS.fertiles) && s.mode === 'conception' && an.reliable && an.fertile) le(an.fertile[0], VAGUE, '09:00');
  if (on(KEYS.bilan) && s.etape === 'transition' && s.mode === 'cycle') { const [a, m] = today.split('-').map(Number); le(m === 12 ? `${a + 1}-01-01` : `${a}-${String(m + 1).padStart(2, '0')}-01`); }

  // une seule notification datée par jour ; un rendez-vous passe avant le reste
  const parJour = new Map<string, { at: string; body: string }>();
  for (const d of dates.sort((a, b) => a.at.localeCompare(b.at))) { const j = d.at.slice(0, 10), x = parJour.get(j); if (!x || (d.body === RDV && x.body !== RDV)) parJour.set(j, d); }
  return [...jours, ...parJour.values()].slice(0, MAX_RAPPELS).map((p, i) => ({ ...p, id: i + 1, title: 'Kiva' }));
}

/** Rappels proposés dans « Mes rappels », selon la situation. [clé, titre, sous-titre, heure réglable] */
export function rappelsProposes(s: EtatRappels): { cle: string; sous: string; heure?: true }[] {
  const enfant = !!s.naissance || autresSuivis(s).length > 0, c = s.contraception;
  return [
    ...(c && (c.methode === 'pilule' || c.prochain) ? [{ cle: KEYS.contraception, ...(c.methode === 'pilule' ? { sous: 'Chaque jour', heure: true as const } : { sous: 'Avant la date et le jour même' }) }] : []),
    ...(s.mode === 'grossesse' && s.lmp ? [{ cle: KEYS.grossesse, sous: 'Consultations conseillées, préparation' }] : []),
    ...(enfant ? [{ cle: KEYS.suites, sous: 'Pour votre santé à vous' }, { cle: KEYS.vaccins, sous: 'Deux jours avant, puis si ce n’est pas coché' }] : []),
    ...(s.mode === 'grossesse' || s.mode === 'conception' ? [{ cle: KEYS.complements, sous: 'Ceux donnés par votre soignant', heure: true as const }] : []),
    ...(s.mode === 'conception' ? [{ cle: KEYS.fertiles, sous: 'Le premier jour, si la prévision est fiable' }] : []),
    ...(s.etape === 'transition' && s.mode === 'cycle' ? [{ cle: KEYS.bilan, sous: 'Le premier du mois' }] : []),
  ];
}
