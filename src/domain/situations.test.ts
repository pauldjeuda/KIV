// Les cas de figure du cycle et des prévisions, en calcul pur.
import { describe, expect, it } from 'vitest';
import { analyse, cyclesUtiles } from './cycle';
import { classer, periods, plus, type Flux } from './periods';
import { prochainePause, rappelsContraception, hormonale } from './contraception';
import { afficher, ageCorrige, autresSuivis, clore, FICHE_VIDE, nouveauxEnfants, rappelsEnfants } from './enfants';
import { controleNaissance, decalageCycle, lireSemaines, lmpFromEcho, termeSiPremature } from './pregnancy';
import { resumeCycle } from './resume';
import { typeSaignement, type Etat } from './situation';

const J = '2026-01-01', j = (n: number) => plus(J, n);
const serie = (debut: number, n: number, flux: Flux = 'moyen') => Array.from({ length: n }, (_, i) => ({ date: j(debut + i), flux }));
const chaine = (lens: number[]) => lens.reduce((a, l) => [...a, plus(a[a.length - 1], l)], [J]);
const natures = (...g: { date: string; flux: Flux }[][]) => classer(periods(g.flat())).map((p) => p.nature);

describe('saignements : règles ou non', () => {
  it('cas 6 : un jour léger au milieu du cycle n’est pas un nouveau cycle', () => expect(natures(serie(0, 5), serie(14, 1, 'leger'))).toEqual(['regles', 'entre']));
  it('cas 7 : des règles avec une pause restent un seul cycle', () => expect(natures(serie(0, 2), serie(6, 2))).toEqual(['regles', 'entre']));
  it('cas 5 : cycles de 16 à 20 jours, on demande une fois ; confirmés, ils comptent ensuite', () => {
    const ps = periods([serie(0, 4), serie(19, 4), serie(38, 4), serie(57, 4)].flat());
    expect(classer(ps)[1].nature).toBe('a-confirmer');
    expect(classer(ps, { [j(19)]: 'regles' }).map((p) => p.nature)).toEqual(['regles', 'regles', 'regles', 'regles']);
  });
  it('un flux non précisé n’est jamais supposé léger', () => {
    const p = periods([...serie(0, 5), { date: j(25), flux: 'leger' as Flux, precise: false }]);
    expect(classer(p)[1].nature).toBe('regles');
  });
});

describe('prévisions', () => {
  it('cas 2 : un seul début, fenêtre de 24 à 38 jours, pas de retard avant', () => {
    expect(analyse([J], j(30))).toMatchObject({ fenetre: [j(24), j(38)], etat: 'attendues', delayDays: 0 });
    expect(analyse([J], j(40))).toMatchObject({ etat: 'retard', delayDays: 2 });
  });
  it('cas 4 : cycles de 75 jours, pas de faux retard au 41e jour', () => {
    const c = chaine([75, 80, 70]), a = analyse(c, plus(c[3], 40));
    expect(a).toMatchObject({ etat: 'avant', delayDays: 0, cycles: [75, 80, 70] });
  });
  it('cas 8 : un mois oublié est écarté', () => expect(cyclesUtiles([28, 56])).toEqual({ cycles: [28], oublis: [56] }));
  it('cas 9 : cycles de 26 à 33 jours, attendues au 33e jour, retard ensuite', () => {
    const c = chaine([26, 33, 30, 28]), d = c[4];
    expect(analyse(c, plus(d, 32))).toMatchObject({ etat: 'attendues', delayDays: 0 });
    expect(analyse(c, plus(d, 35))).toMatchObject({ etat: 'retard', delayDays: 2 });
  });
  it('cas 10 : plus de 90 jours, une question et aucun nombre de jours de retard', () => {
    const a = analyse(chaine([28, 28, 28]), j(500));
    expect(a).toMatchObject({ etat: 'absence', delayDays: 0 }); expect(JSON.stringify(resumeCycle(a, j(500)))).toMatch(/Plus d’un an/);
  });
  it('cas 11 : règles en cours, puis finies', () => {
    expect(resumeCycle(analyse([J], j(1)), j(1)).anneau).toEqual(['Vos règles', 'jour 2', 'encore 3 jours environ']);
    expect(analyse([J], j(3), [], { finies: true }).enCours).toBeNull();
  });
  it('cas 12 : règles de plus de 8 jours signalées', () => {
    expect(analyse([J], j(9), [], { dernierJour: j(9) }).longues).toBe(true); expect(analyse([J], j(7), [], { dernierJour: j(7) }).longues).toBe(false);
  });
  it('cas 14 et 15 : premières années et transition, fenêtre large ou aucune fertilité', () => {
    expect(analyse([J], j(10), [], { etape: 'debut' }).fenetre).toEqual([j(21), j(45)]);
    for (const etape of ['debut', 'transition'] as const) expect(analyse(chaine([28, 28, 28]), j(90), [], { etape }).fertile).toBeNull();
  });
  it('cas 19 : un test positif place l’ovulation au lendemain ; un test d’un cycle passé ne compte pas', () => {
    const c = chaine([28, 28, 28]);
    expect(analyse(c, plus(c[3], 20), [], { testPositif: plus(c[3], 18) })).toMatchObject({ parTest: true, ovulation: plus(c[3], 19) });
    expect(analyse(c, plus(c[3], 20), [], { testPositif: c[2] }).parTest).toBe(false);
  });
});

describe('contraception', () => {
  const pilule = { methode: 'pilule', debut: J, rythme: '21+7' } as const;
  it('cas 16 : la pause est prévue, sans fertilité ni retard', () => {
    expect(prochainePause(pilule, j(5))).toEqual([j(21), j(27)]); expect(prochainePause(pilule, j(30))).toEqual([j(49), j(55)]);
    const a = analyse(chaine([28, 28, 28]), j(200), [], { contraception: pilule });
    expect(a).toMatchObject({ fertile: null, ovulation: null, delayDays: 0 });
  });
  it('cas 17 : injection, implant, stérilet hormonal, pilule sans pause : rien n’est prévu', () => {
    for (const c of [{ methode: 'injection' }, { methode: 'implant' }, { methode: 'sterilet-hormonal' }, { methode: 'pilule', rythme: 'continu' }] as const) expect(analyse(chaine([28, 28, 28]), j(130), [], { contraception: { ...c, debut: J } })).toMatchObject({ bloque: 'hormones', nextStart: null, fertile: null, delayDays: 0 });
    for (const m of ['sterilet-cuivre', 'preservatif'] as const) { expect(hormonale({ methode: m, debut: J })).toBe(false); expect(analyse(chaine([28, 28, 28]), j(90), [], { contraception: { methode: m, debut: J } }).fertile).not.toBeNull(); }
  });
  it('rappels : avant la date notée et le jour même, jamais dans le passé', () => {
    const c = { methode: 'injection', debut: J, prochain: j(90) } as const;
    expect(rappelsContraception(c, j(10)).map((r) => r.at)).toEqual([`${j(87)}T09:00`, `${j(90)}T09:00`]); expect(rappelsContraception(c, j(95))).toEqual([]);
  });
});

describe('grossesse', () => {
  it('cas 22 : échographie', () => { expect(lireSemaines('12 semaines + 3 jours')).toBe(87); expect(lireSemaines('12+3')).toBe(87); expect(lireSemaines('12')).toBe(84); for (const x of ['', 'abc', '12+9', '60', '2']) expect(lireSemaines(x)).toBeNull(); expect(lmpFromEcho(j(87), 87)).toBe(J); });
  it('cas 23 : cycle régulier de 35 jours = 7 jours de plus ; irrégulier = aucun ajout', () => { expect(decalageCycle({ cycles: [35, 35, 35], cycleLength: 35 })).toBe(7); expect(decalageCycle({ cycles: [21, 45, 33], cycleLength: 33 })).toBe(0); expect(decalageCycle({ cycles: [35], cycleLength: 35 })).toBe(0); });
  it('cas 31 et 36 : date de naissance impossible, prématuré', () => {
    expect(controleNaissance(J, j(100), j(200))).toBe('trop-tot'); expect(controleNaissance(J, j(320), j(330))).toBe('trop-tard'); expect(controleNaissance(J, j(270), j(271))).toBe('ok'); expect(controleNaissance(null, j(5), j(4))).toBe('futur');
    expect(termeSiPremature(J, j(230))).toBe(j(280)); expect(termeSiPremature(J, j(270))).toBeNull(); expect(ageCorrige(j(280), j(301))).toBe(3);
  });
});

describe('que peut être un saignement', () => {
  const e: Etat = { mode: 'cycle', lmp: null, naissance: null, enfants: [], perte: null, cycleDepuis: null, grossesses: [], contraception: null };
  it('grossesse, suites de naissance, perte', () => {
    expect(typeSaignement({ ...e, lmp: J, mode: 'grossesse' }, j(70), true)).toBe('grossesse');
    expect(typeSaignement({ ...e, lmp: J, mode: 'grossesse' }, j(3), true)).toBe('regles');
    const n = { ...e, naissance: J };
    expect([10, 40, 60].map((d) => typeSaignement(n, j(d), false))).toEqual(['suites-naissance', 'suites-naissance-ou-regles', 'regles']);
    const p = { ...e, perte: { date: J } };
    expect([3, 25, 50].map((d) => typeSaignement(p, j(d), false))).toEqual(['perte', 'perte-ou-regles', 'regles']);
  });
});

describe('une fiche par enfant', () => {
  const vide = { ...FICHE_VIDE, enfants: [] };
  const aine = { ...vide, ...nouveauxEnfants(vide, '2024-01-01', null, 1, 1), vaccins: { bcg: '2024-01-01' }, mesures: [{ id: 1, date: '2024-06-01', kg: 9, cm: null }] };
  it('cas 35 : le deuxième enfant part de zéro, l’aîné garde tout, on passe de l’un à l’autre', () => {
    const s = nouveauxEnfants(aine, J, null, 1, 2);
    expect(s.vaccins).toEqual({}); expect(s.mesures).toEqual([]); expect(autresSuivis(s)[0].vaccins).toEqual({ bcg: '2024-01-01' });
    const r = afficher(s, 1); expect(r.vaccins).toEqual({ bcg: '2024-01-01' }); expect(r.enfants.map((e) => e.enfantId)).toEqual([2]);
  });
  it('cas 27 : des jumeaux ont chacun leur fiche et leurs rappels, sans numéro en double', () => {
    const s = nouveauxEnfants(vide, J, null, 2, 10); expect([s.enfantNom, s.enfants[0].enfantNom]).toEqual(['Bébé 1', 'Bébé 2']);
    const r = rappelsEnfants(s, J); expect(r.length).toBe(16); expect(new Set(r.map((x) => x.id)).size).toBe(16);
  });
  it('cas 39 : après un décès, plus de rappel pour cet enfant ; un jumeau continue', () => {
    const s = clore(nouveauxEnfants(vide, J, null, 2, 10), 'deces');
    expect(s.enfantNom).toBe('Bébé 2'); expect(rappelsEnfants(s, J).length).toBe(8); expect(s.enfants[0]).toMatchObject({ clos: 'deces', naissance: J });
    expect(rappelsEnfants(clore(s, 'deces'), J)).toEqual([]);
  });
});
