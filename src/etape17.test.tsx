// L'application vivante : dessins, recommandations, alertes, rendez-vous, contenus et calendrier suivent vraiment les données.
import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import { memoryDb, useDb } from './data/db';
import * as ecr from './data/ecritures';
import { DEFAULTS, addEntries, endPregnancy, getAnalysis, getContexte, getState, setState, startPregnancy } from './data/store';
import { addDays, iso, today } from './data/dates';
import { ARTICLES, CATEGORIES } from './content/articles';
import { TRANCHES, tranche } from './content/ages';
import { BEBE as PHRASES, PERIODES } from './content/semainesTextes';
import { conseilRepas } from './content/repas';
import { anneauDe, trace } from './domain/anneau';
import { alerteSymptomes, alerteTemperature, joursDifficiles, lireTension, niveauTension } from './domain/alertes';
import { BEBE, recommander, signaux } from './domain/recos';
import { rappelsRdv } from './domain/reminders';
import { aVenir, reperesVie } from './domain/vie';
import { dessinBebe, avecVentre, ventre } from './illustrations/bebe';
import { dessinEnfant } from './illustrations/enfant';
import { traduire } from './i18n/traduire';
import mere22 from './assets/Grossesse22-1.svg?raw';
import mere36 from './assets/Grossesse36-1.svg?raw';

const ago = (n: number) => iso(addDays(today(), -n)), dans = (n: number) => ago(-n);
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const ouvrir = (path: string) => { window.history.pushState({}, '', path); return render(<App />); };
const regles = (...debuts: number[]) => addEntries(debuts.flatMap((n) => Array.from({ length: 5 }, (_, i) => ({ date: ago(n - i), kind: 'regles' as const, label: 'Règles', detail: '' }))).filter((e) => e.date <= ago(0)));
const note = (kind: 'symptomes' | 'humeur', detail: string, n = 0) => addEntries([{ date: ago(n), kind, label: kind, detail }]);
const dialogue = (re: RegExp) => waitFor(() => { const d = document.querySelector('[role=dialog]'); expect(d?.textContent).toMatch(re); return d!; });
const bouton = async (re: RegExp) => { const b = await waitFor(() => { const x = find(document.body, '[role=dialog] button', re); expect(x).toBeTruthy(); return x; }); fireEvent.click(b); };
const ids = () => recommander(getContexte()).map((r) => r.id);
/** Choisit des symptômes, une douleur, puis enregistre. */
const symptomes = async (noms: RegExp[], douleur?: number) => {
  const { container } = ouvrir('/saisie/symptomes');
  await waitFor(() => expect(find(container, 'button', noms[0])?.dataset.h).toBe('1'));
  await Promise.resolve();
  noms.forEach((n) => fireEvent.click(find(container, 'button', n)));
  if (douleur !== undefined) fireEvent.input(container.querySelector('input[type=range]')!, { target: { value: String(douleur) } });
  fireEvent.click(find(container, 'a', /^Enregistrer/));
  return container;
};
beforeEach(async () => { await ecr.abandonner(); ecr.bloquerEcritures(false); useDb(memoryDb()); setState({ ...DEFAULTS, onboarded: true }); await ecr.toutEcrit(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('dessins', () => {
  test('un dessin différent pour chacune des 39 semaines, et pour les jumeaux', () => {
    const s = Array.from({ length: 39 }, (_, i) => dessinBebe(i + 4));
    expect(new Set(s).size).toBe(39);
    for (const x of [...s, dessinBebe(30, 2), dessinBebe(30, 3)]) { expect(x).not.toMatch(/NaN|undefined|Infinity/); expect(new DOMParser().parseFromString(x, 'image/svg+xml').querySelector('parsererror')).toBeNull(); }
    expect(dessinBebe(30, 2)).not.toBe(dessinBebe(30));
  });
  test('le ventre grandit et garde les tailles des maquettes à 22 et 36 SA', () => {
    for (let w = 15; w <= 41; w++) expect(ventre(w)).toBeGreaterThanOrEqual(ventre(w - 1));
    expect([ventre(22), ventre(36)]).toEqual([1, 1.4]);
    expect(avecVentre(mere22, 16)).not.toBe(avecVentre(mere22, 20)); expect(avecVentre(mere36, 30)).not.toBe(avecVentre(mere36, 38));
  });
  test('l’enfant change de dessin à 4, 7, 12 et 24 mois', () => {
    expect(dessinEnfant(2)).toBeNull();
    expect(new Set([5, 8, 15, 30].map(dessinEnfant)).size).toBe(4); expect(dessinEnfant(4)).toBe(dessinEnfant(6.9));
  });
  test('l’accueil montre le dessin de la semaine ; rien quand le contenu bébé est masqué', async () => {
    startPregnancy(ago(18 * 7), 'regles'); setState({ mode: 'grossesse' });
    const { container } = ouvrir('/tabs/accueil');
    const i = await waitFor(() => { const x = container.querySelector<HTMLImageElement>('img[alt="Illustration du bébé à 18 semaines"][data-nv]'); expect(x).toBeTruthy(); return x!; });
    expect(decodeURIComponent(i.src)).toContain(dessinBebe(18));
    setState({ masquerBebe: true }); expect(i.style.display).toBe('none');
  });
  test('l’accueil de l’enfant suit son âge : dessin, conseils, et plus de « première semaine »', async () => {
    setState({ mode: 'naissance', naissance: ago(250) });
    const { container } = ouvrir('/tabs/accueil');
    await waitFor(() => expect(container.querySelector('img[alt="Un bébé assis joue avec une balle"]')).toBeTruthy());
    expect(container.textContent).toContain('DE 6 À 8 MOIS');
    expect(find(container, 'a', /^Visite de la première semaine/).style.display).toBe('none');
    setState({ naissance: ago(5) });
    expect(container.querySelector('img[alt="Une mère et son bébé"]')).toBeTruthy(); expect(find(container, 'a', /^Visite de la première semaine/).style.display).not.toBe('none');
    fireEvent.click(find(container, 'a', /^Visite de la première semaine/));
    await waitFor(() => expect(window.location.pathname).toBe('/naissance/carnet'));
  });
});

describe('recommandations', () => {
  test('toutes les lectures citées existent, et la liste BEBE couvre les catégories Grossesse et Bébé', () => {
    const tous = new Set(ARTICLES.map((a) => a.id));
    for (const id of BEBE) expect(tous.has(id), id).toBe(true);
    for (const a of ARTICLES) if (a.cat === 'Grossesse' || a.cat === 'Bébé') expect(BEBE.has(a.id), a.id).toBe(true);
    const c = getContexte();
    const vies = (['cycle', 'conception', 'grossesse', 'enfant', 'perte'] as const).flatMap((situation) => [null, 5, 100, 200, 400].flatMap((n) => [null, 8, 16, 22, 30, 38].map((semaine) => ({ ...c, situation, ageEnfant: n, semaine }))));
    for (const v of vies) { const r = recommander(v, 99); expect(new Set(r.map((x) => x.id)).size).toBe(r.length); for (const x of r) { expect(tous.has(x.id), x.id).toBe(true); expect(traduire(x.raison), x.raison).not.toBeNull(); } }
  });
  test('ce qui est noté passe en premier, avec sa raison', () => {
    regles(20); const avant = ids();
    note('symptomes', 'Crampes, Maux de tête · douleur 4/10'); note('humeur', 'Calme · sommeil 4 h 30');
    const r = recommander(getContexte());
    expect(r.map((x) => x.id)).not.toEqual(avant);
    expect(r.find((x) => x.id === 'regles-douleurs')!.raison).toBe('Parce que vous avez noté des crampes');
    expect(r.find((x) => x.id === 'sommeil')!.raison).toBe('Parce que vos nuits notées sont courtes');
  });
  test('une saisie de plus de 14 jours ne compte plus', () => { note('symptomes', 'Crampes', 20); expect(signaux(getState().entries, ago(0)).n('Crampes')).toBe(0); });
  test('les profils ne reçoivent pas les mêmes lectures', () => {
    const v: string[] = []; const voir = (x: Partial<typeof DEFAULTS>) => { setState({ ...DEFAULTS, onboarded: true, ...x }); v.push(ids().join()); };
    voir({}); voir({ mode: 'conception' }); voir({ etape: 'debut' }); voir({ etape: 'transition' });
    for (const w of [8, 16, 24, 32, 38]) voir({ mode: 'grossesse', lmp: ago(w * 7) });
    voir({ mode: 'grossesse', lmp: ago(140), bebes: 2 });
    for (const j of [5, 90, 200, 500]) voir({ mode: 'naissance', naissance: ago(j) });
    voir({ perte: { date: ago(10), imprecise: false }, cycleDepuis: ago(10), masquerBebe: true });
    expect(new Set(v).size).toBe(v.length);
  });
  test('après une perte : jamais de lecture sur la grossesse ou le bébé, même avec des symptômes', () => {
    startPregnancy(ago(80), 'regles'); endPregnancy(ago(3), 'perte'); setState({ mode: 'cycle', perte: { date: ago(3), imprecise: false }, masquerBebe: true });
    note('symptomes', 'Crampes, Maux de tête, Fatigue, Appétit'); note('humeur', 'Triste'); note('humeur', 'Triste', 1);
    const r = recommander(getContexte(), 99); expect(r[0].id).toBe('moral'); for (const x of r) expect(BEBE.has(x.id), x.id).toBe(false);
  });
  test('enfant non allaité : pas de lecture sur l’allaitement', () => {
    setState({ mode: 'naissance', naissance: ago(10), allaitement: 'non' });
    expect(recommander(getContexte(), 99).map((x) => x.id)).not.toEqual(expect.arrayContaining(['allaitement'])); expect(tranche(10, null, false).repas).toMatch(/lait choisi/);
  });
  test('« À lire pour vous », après une saisie, ouvre la lecture liée à cette saisie', async () => {
    const c = await symptomes([/^Crampes/], 3);
    const l = await waitFor(() => { const x = find(c, '[role=button]', /Règles douloureuses/); expect(x).toBeTruthy(); return x; });
    expect(l.textContent).toContain('Parce que vous avez noté des crampes');
    fireEvent.click(l); await waitFor(() => expect(window.location.pathname).toBe('/tabs/explorer/article'));
    await waitFor(() => expect(find(document.body, 'h1', /^Règles douloureuses/)).toBeTruthy());
  });
  test('Bien manger : le conseil suit la situation', () => {
    const t = [{}, { mode: 'grossesse' as const, lmp: ago(60) }, { mode: 'grossesse' as const, lmp: ago(240) }, { mode: 'naissance' as const, naissance: ago(20) }, { mode: 'naissance' as const, naissance: ago(300) }].map((x) => { setState({ ...DEFAULTS, ...x }); const c = conseilRepas(getContexte()); if (c.article) expect(ARTICLES.some((a) => a.id === c.article)).toBe(true); for (const s of [c.sur, c.titre, c.texte]) expect(traduire(s), s).not.toBeNull(); return c.titre; });
    expect(new Set(t).size).toBe(5);
  });
});

describe('alertes', () => {
  test('règles pures', () => {
    expect(alerteSymptomes(['Maux de tête'], 10, true)).toBe('tete'); expect(alerteSymptomes(['Maux de tête'], null, true)).toBe('question-tete'); expect(alerteSymptomes(['Maux de tête'], 3, false)).toBeNull();
    expect(alerteSymptomes(['Crampes'], 7, true)).toBe('ventre'); expect(alerteSymptomes(['Crampes'], 7, false)).toBeNull(); expect(alerteSymptomes(['Crampes'], 9, false)).toBe('douleur');
    expect(alerteTemperature(38, true)).toBe('fievre'); expect(alerteTemperature(37.9, true)).toBeNull();
    expect([lireTension('12/8'), lireTension('120/80'), lireTension('14,5 / 9'), lireTension('12'), lireTension('8/12'), lireTension('abc')]).toEqual([[120, 80], [120, 80], [145, 90], null, null, null]);
    expect([niveauTension(139, 89), niveauTension(140, 80), niveauTension(120, 90), niveauTension(160, 100), niveauTension(150, 110)]).toEqual([null, 'haute', 'haute', 'tres-haute', 'tres-haute']);
  });
  test('32 SA, maux de tête à 10/10 : la saisie est gardée et l’alerte s’ouvre (118, jamais SAMU ni 119)', async () => {
    startPregnancy(ago(32 * 7), 'regles'); setState({ mode: 'grossesse' });
    await symptomes([/^Maux de tête/], 10);
    const d = await dialogue(/Ce mal de tête doit être vu.*118/s); expect(d.textContent).not.toMatch(/SAMU|119/);
    expect(getState().entries[0].detail).toBe('Maux de tête · douleur 10/10');
    await bouton(/^Voir les signes/); await waitFor(() => expect(window.location.pathname).toBe('/aide/signes'));
  });
  test('32 SA, mal de tête léger : une question, puis la suite normale', async () => {
    startPregnancy(ago(32 * 7), 'regles'); setState({ mode: 'grossesse' });
    await symptomes([/^Maux de tête/]); await dialogue(/vue trouble/); await bouton(/^Non$/); await bouton(/^J’ai compris/);
    await waitFor(() => expect(window.location.pathname).toBe('/saisie/enregistre'));
  });
  test('sans grossesse, un symptôme léger n’ouvre aucune fenêtre', async () => {
    await symptomes([/^Maux de tête/], 2); await waitFor(() => expect(window.location.pathname).toBe('/saisie/enregistre')); expect(document.querySelector('[role=dialog]')).toBeNull();
  });
  test('humeur triste trois fois : l’aide est proposée une seule fois par semaine', async () => {
    note('humeur', 'Triste', 2); note('humeur', 'Anxieuse', 1);
    expect(joursDifficiles(getState().entries, [], ago(0))).toBe(false);
    const saisir = async () => { const { container } = ouvrir('/saisie/humeur'); await waitFor(() => expect(find(container, 'button', /^Triste/)?.dataset.h).toBe('1')); fireEvent.click(find(container, 'button', /^Triste/)); fireEvent.click(find(container, 'a', /^Enregistrer/)); };
    await saisir(); await dialogue(/Vous n’avez pas à rester seule/); await bouton(/^Voir l’aide/); await waitFor(() => expect(window.location.pathname).toBe('/aide/soutien'));
    cleanup(); await saisir(); await waitFor(() => expect(window.location.pathname).toBe('/saisie/enregistre')); expect(document.querySelector('[role=dialog]')).toBeNull();
  });
  test('Mon suivi : tension très haute et mouvements en baisse alertent ; tout est gardé puis rangé avec la grossesse', async () => {
    startPregnancy(ago(30 * 7), 'regles'); setState({ mode: 'grossesse' });
    const { container } = ouvrir('/grossesse/suivi');
    fireEvent.click(await waitFor(() => { const b = find(container, 'button', /^Noter ma tension/); expect(b).toBeTruthy(); return b; }));
    const ta = await waitFor(() => { const t = document.querySelector<HTMLTextAreaElement>('[role=dialog] textarea'); expect(t).toBeTruthy(); return t!; });
    fireEvent.change(ta, { target: { value: '17/11' } }); await bouton(/^Enregistrer/);
    await dialogue(/170\/110.*118/s); await bouton(/^J’ai compris/);
    expect(getState().mesuresMere[0]).toMatchObject({ sys: 170, dia: 110 }); expect(container.textContent).toContain('Tension : 170/110');
    fireEvent.click(find(container, 'button', /^Moins, ou pas du tout/)); await dialogue(/Allez à la maternité maintenant/); await bouton(/^J’ai compris/);
    expect(getState().mouvements).toEqual([{ date: ago(0), etat: 'moins' }]);
    endPregnancy(ago(0), 'naissance'); expect(getState()).toMatchObject({ mesuresMere: [], mouvements: [] }); expect(getState().grossesses[0].mesures).toHaveLength(1);
  });
  test('après une perte, l’écran des signes ne s’ouvre pas sur « enceinte »', async () => {
    setState({ perte: { date: ago(3), imprecise: false }, masquerBebe: true });
    const { container } = ouvrir('/aide/signes');
    await waitFor(() => expect(container.querySelectorAll('button[aria-pressed=true]')).toHaveLength(1));
    expect(container.querySelector('button[aria-pressed=true]')!.textContent).toMatch(/Autre/);
  });
});

test('les textes des alertes sont entièrement traduits, avec les mêmes numéros', () => {
  const src = import.meta.glob('./behaviors/alertes.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const code = Object.values(src)[0];
  const ou = ['Allez maintenant à la maternité ou au centre de santé le plus proche.', 'Allez maintenant au centre de santé ou à l’hôpital le plus proche.'];
  const phrases = [...code.matchAll(/urgence\('([^']+)', `([^`]+)`/g)].flatMap(([, a, b]) => [a, ...ou.map((o) => b.replace('${OU()}', o).replace('${sys}/${dia}', '170/110') + ' Si vous ne pouvez pas vous déplacer ou si cela s’aggrave, appelez le 118.')]);
  const autres = [...code.matchAll(/(?:title: '|text: ['`])([^'`]+?)(?:\\n\\n\$\{EXEMPLE\})?['`]/g)].map((m) => m[1].replace('${sys}/${dia}', '150/95').replace('${DOULEUR_FORTE}', '8')).filter((x) => !/^\$\{/.test(x));
  expect(phrases.length).toBeGreaterThanOrEqual(12); expect(autres.length).toBeGreaterThanOrEqual(10);
  for (const x of [...phrases, ...autres]) { const en = traduire(x); expect(en, x).not.toBeNull(); expect(en!, x).not.toMatch(/[éèêàç]|maternité| le | la /); if (x.includes('118')) expect(en).toContain('118'); }
});

describe('rendez-vous', () => {
  test('rappel la veille à 18 h, sinon le matin même ; rien pour le passé ou ce qui est fait', () => {
    const m = '2026-12-10T19:00', r = (date: string, fait = false) => ({ date, fait });
    expect(rappelsRdv([r('2026-12-20'), r('2026-12-11'), r('2026-12-10'), r('2026-12-15', true)], m)).toEqual([{ id: 200, at: '2026-12-11T07:00' }, { id: 201, at: '2026-12-19T18:00' }]);
    expect(rappelsRdv(Array.from({ length: 40 }, () => r('2027-01-01')), m)).toHaveLength(20);
  });
  test('l’interrupteur ne dit plus qu’aucun rendez-vous n’est noté quand il y en a un', async () => {
    setState({ rdv: [{ id: 1, titre: 'Échographie', date: dans(5), fait: false }] });
    const { container } = ouvrir('/tabs/moi/rappels');
    const l = await waitFor(() => { const x = find(container, 'label', /^Rendez-vous médicaux/); expect(x).toBeTruthy(); return x; });
    fireEvent.click(l.querySelector('input')!);
    await waitFor(() => expect(document.body.textContent).toContain('1 rendez-vous à venir : Kiva vous préviendra la veille'));
  });
});

describe('anneau', () => {
  test('longueur des arcs et place du point suivent le cycle', () => {
    regles(100, 72, 44, 16); const a = anneauDe(getAnalysis(), ago(0));
    expect(a.arcs.map((x) => x.nom)).toEqual(['regles', 'avant', 'fertile', 'apres']); expect(a.arcs[0].de).toBe(0); expect(a.arcs.at(-1)!.a).toBe(360);
    expect(a.point).toBeCloseTo((16.5 / 28) * 360, 0);
    setState({ ...DEFAULTS }); regles(80, 45, 10); const b = anneauDe(getAnalysis(), ago(0)); expect(b.point).toBeLessThan(a.point!); expect(b.arcs[0].a).toBeLessThan(a.arcs[0].a);
    for (const x of [...a.arcs, ...b.arcs]) expect(trace(x)).not.toMatch(/NaN/);
  });
  test('sans prévision, pas de point', () => { expect(anneauDe(getAnalysis(), ago(0)).point).toBeNull(); startPregnancy(ago(70), 'regles'); expect(anneauDe(getAnalysis(), ago(0)).arcs).toEqual([]); });
});

describe('contenus et calendrier', () => {
  test('une phrase propre à chaque semaine ; chaque semaine a une seule période', () => {
    expect(Object.keys(PHRASES)).toHaveLength(39); expect(new Set(Object.values(PHRASES)).size).toBe(39);
    for (let w = 4; w <= 42; w++) expect(PERIODES.filter((p) => w >= p.de && w <= p.a), String(w)).toHaveLength(1);
    expect(new Set(PERIODES.map((p) => JSON.stringify(p.corps))).size).toBe(PERIODES.length);
  });
  test('âges : aucune semaine de vie sans contenu, âge corrigé respecté, tout est traduit', () => {
    for (let j = 0; j < 1500; j++) expect(tranche(j, null, true)).toBeTruthy();
    expect(tranche(190, 130, true).titre).toBe('De 4 à 6 mois'); // né avant terme : pas de repas avant l'âge corrigé
    for (const t of [...TRANCHES, tranche(1, null, false)]) for (const s of [t.titre, t.titre.toUpperCase(), t.phrase, t.repas, t.sommeil, t.eveil]) expect(traduire(s), s).not.toBeNull();
    expect(CATEGORIES.length).toBe(6);
  });
  test('le calendrier n’est jamais vide pendant une grossesse ou avec un enfant', async () => {
    startPregnancy(ago(140), 'regles'); setState({ mode: 'grossesse', rdv: [{ id: 1, titre: 'Échographie', date: dans(6), fait: false }] });
    const { container } = ouvrir('/tabs/calendrier');
    await waitFor(() => expect(container.textContent).toContain('À venir')); expect(container.textContent).toContain('Échographie'); expect(container.textContent).toContain('Terme estimé'); expect(container.textContent).toContain('20 SA');
    cleanup(); setState({ ...DEFAULTS, onboarded: true, mode: 'naissance', naissance: ago(20) });
    const { container: c2 } = ouvrir('/tabs/calendrier'); await waitFor(() => expect(c2.textContent).toContain('Vaccins : 6 semaines'));
  });
  test('contenu bébé masqué : aucun vaccin dans le calendrier', () => { const m = reperesVie({ ...DEFAULTS, naissance: ago(20), masquerBebe: true }, ago(0)); expect(aVenir(m, ago(0))).toEqual([]); });
});
