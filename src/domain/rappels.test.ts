import { describe, expect, it } from 'vitest';
import { analyse } from './cycle';
import { nouveauxEnfants } from './enfants';
import { gap, plus } from './periods';
import { heureDe, MAX_RAPPELS, planifier, rappelsProposes, type EtatRappels } from './rappels';
import { KEYS } from './reminders';
import { DEFAULTS } from '../data/store';

const T = '2026-06-10', rien = analyse([], T);
const etat = (p: Partial<EtatRappels>): EtatRappels => ({ ...(DEFAULTS as unknown as EtatRappels), ...p });
const plan = (p: Partial<EtatRappels>, an = rien, h = '08:00') => planifier(etat(p), an, T, h);
const jours = (l: { at?: string }[]) => l.map((x) => gap(x.at!.slice(0, 10), T));
const tous = Object.fromEntries(Object.values(KEYS).map((k) => [k, true]));

describe('tous les rappels', () => {
  it('rien de choisi : rien ; numéros uniques ; aucun mot de santé ; une seule notification datée par jour', () => {
    expect(plan({ mode: 'grossesse', lmp: plus(T, -70), naissance: plus(T, -20) })).toEqual([]);
    const l = plan({ rappels: tous, mode: 'grossesse', lmp: plus(T, -70), naissance: plus(T, -1), rdv: [{ date: plus(T, 4), fait: false }], contraception: { methode: 'pilule', debut: T }, etape: 'transition' });
    expect(new Set(l.map((x) => x.id)).size).toBe(l.length);
    for (const x of l) expect(x.body).not.toMatch(/règles|cycle|grossesse|bébé|vaccin|pilule|fertil|enceinte|médic|contracept/i);
    const d = l.filter((x) => x.at).map((x) => x.at!.slice(0, 10)); expect(new Set(d).size).toBe(d.length);
  });
  it('grossesse : trois jours avant chaque contact conseillé, et un rendez-vous noté le remplace', () => {
    const lmp = plus(T, -20 * 7 + 10), l = plan({ rappels: { [KEYS.grossesse]: true }, mode: 'grossesse', lmp });
    expect(jours(l)).toContain(7); // semaine 20 dans 10 jours
    expect(jours(plan({ rappels: { [KEYS.grossesse]: true }, mode: 'grossesse', lmp, rdv: [{ date: plus(T, 10), fait: false }] }))).not.toContain(7);
  });
  it('après une perte : plus rien sur la grossesse, les compléments ou les jours fertiles, même si les choix restent', () => {
    expect(plan({ rappels: { ...tous, [KEYS.humeur]: false, [KEYS.eau]: false }, mode: 'cycle', lmp: null })).toEqual([]);
  });
  it('après la naissance : jours 3, 7 et 39 pour la mère ; jumeaux : une seule fois', () => {
    const s = { rappels: { [KEYS.suites]: true }, mode: 'naissance' };
    expect(jours(plan({ ...s, naissance: plus(T, -1) }))).toEqual([2, 6, 38]);
    expect(jours(plan({ ...s, ...nouveauxEnfants(etat({ naissance: null }) as never, plus(T, -1), null, 2, 1) as object }))).toEqual([2, 6, 38]);
    expect(plan({ ...s, naissance: plus(T, -60) })).toEqual([]);
  });
  it('vaccin non coché : redit à 7 et 21 jours, puis plus ; rien s’il est fait ou seulement proposé selon le centre', () => {
    const v = { bcg: 'x', vpo0: 'x', penta1: 'x', pcv1: 'x', vpo1: 'x', rota1: 'x', penta2: 'x', pcv2: 'x', vpo2: 'x', rota2: 'x' };
    const n = plus(T, -98), s = { rappels: { [KEYS.vaccins]: true }, naissance: n };
    expect(jours(plan({ ...s, vaccins: v })).slice(0, 2)).toEqual([7, 21]);
    expect(jours(plan({ ...s, vaccins: { ...v, penta3: 'x', pcv3: 'x', vpo3: 'x', vpi: 'x' } }))).not.toContain(7);
    const six = `${plus(T, -183)}`; const l = jours(plan({ ...s, naissance: six, vaccins: { ...v, penta3: 'x', pcv3: 'x', vpo3: 'x', vpi: 'x' } })); expect(l.some((x) => x < 14)).toBe(false);
  });
  it('rendez-vous : la veille, puis une fois deux jours après s’il n’est pas coché', () => {
    const r = { [KEYS.rdv]: true };
    expect(plan({ rappels: r, rdv: [{ date: plus(T, 5), fait: false }] }).map((x) => x.at)).toEqual([`${plus(T, 4)}T18:00`, `${plus(T, 7)}T10:00`]);
    expect(plan({ rappels: r, rdv: [{ date: plus(T, 5), fait: true }] })).toEqual([]);
  });
  it('heure choisie pour la pilule ; une heure abîmée revient à celle de départ', () => {
    const c = { rappels: { [KEYS.contraception]: true }, contraception: { methode: 'pilule' as const, debut: T } };
    expect(plan({ ...c, heures: { [KEYS.contraception]: '07:15' } })[0].daily).toEqual({ hour: 7, minute: 15 });
    expect(plan(c)[0].daily).toEqual({ hour: 20, minute: 30 }); expect(heureDe({ [KEYS.contraception]: '25:99' }, KEYS.contraception)).toBe('20:30');
  });
  it('jours fertiles : seulement si la prévision est fiable et en projet bébé', () => {
    const an = analyse([plus(T, -88), plus(T, -60), plus(T, -32), plus(T, -4)], T), r = { [KEYS.fertiles]: true }; expect(an.reliable).toBe(true);
    expect(plan({ rappels: r, mode: 'conception' }, an)).toHaveLength(1); expect(plan({ rappels: r, mode: 'cycle' }, an)).toEqual([]); expect(plan({ rappels: r, mode: 'conception' })).toEqual([]);
  });
  it('point du mois : le premier du mois suivant, aussi en décembre', () => {
    const s = etat({ rappels: { [KEYS.bilan]: true }, etape: 'transition' }); expect(planifier(s, rien, '2026-12-15', '08:00')[0].at).toBe('2027-01-01T10:00');
  });
  it('jamais plus de 60 : les plus proches restent', () => {
    const l = plan({ rappels: { [KEYS.rdv]: true, [KEYS.vaccins]: true, [KEYS.eau]: true }, naissance: T, rdv: Array.from({ length: 90 }, (_, i) => ({ date: plus(T, i * 3 + 3), fait: false })) });
    expect(l.length).toBeLessThanOrEqual(MAX_RAPPELS); expect(l.filter((x) => x.daily)).toHaveLength(3);
  });
  it('les choix proposés suivent la situation', () => {
    const noms = (p: Partial<EtatRappels>) => rappelsProposes(etat(p)).map((x) => x.cle);
    expect(noms({})).toEqual([]); expect(noms({ mode: 'grossesse', lmp: T })).toEqual([KEYS.grossesse, KEYS.complements]); expect(noms({ naissance: T, mode: 'naissance' })).toEqual([KEYS.suites, KEYS.vaccins]);
    expect(noms({ mode: 'conception' })).toEqual([KEYS.complements, KEYS.fertiles]);
  });
});
