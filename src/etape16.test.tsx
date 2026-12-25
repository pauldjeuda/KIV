// Cas de figure (analyse « Kiva face à Flo ») : chaque test suit un vrai parcours dans l'application.
import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import { memoryDb, useDb } from './data/db';
import * as ecr from './data/ecritures';
import { DEFAULTS, addEntries, cancelPregnancy, endPregnancy, getAnalysis, getHistorique, getState, loadState, restoreData, setState, startPregnancy, undoLast } from './data/store';
import { addDays, iso, today } from './data/dates';
import { buildReport } from './domain/report';
import { planReminders } from './domain/reminders';
import { buildBackup, readBackup } from './domain/backup';
import { resumeCycle } from './domain/resume';
import { traduire } from './i18n/traduire';

const ago = (n: number) => iso(addDays(today(), -n));
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const serie = (n: number, len = 5, x = {}) => Array.from({ length: len }, (_, i) => ({ date: ago(n - i), kind: 'regles' as const, label: 'Règles', detail: '', ...x }));
const ouvrir = (path: string) => { window.history.pushState({}, '', path); return render(<App />); };
const bouton = async (re: RegExp) => { const b = await waitFor(() => { const x = find(document.body, '[role=dialog] button', re); expect(x).toBeTruthy(); return x; }); fireEvent.click(b); };
const date = async (titre: RegExp, v: string, ok: RegExp) => {
  const i = await waitFor(() => { const x = [...document.querySelectorAll<HTMLInputElement>('[role=dialog] input[type=date]')].find((e) => titre.test(e.getAttribute('aria-label') ?? '')); expect(x).toBeTruthy(); return x!; });
  fireEvent.change(i, { target: { value: v } }); fireEvent.click(find(document.body, '[role=dialog] button', ok));
};
/** Touche le grand bouton du menu Saisie. */
const saigner = async () => { const { container } = ouvrir('/saisie'); const a = await waitFor(() => { const x = find(container, 'a', /^(Mes règles ont commencé|Noter un saignement)/); expect(x?.dataset.h).toBe('1'); return x; }); fireEvent.click(a); };

beforeEach(async () => { await ecr.abandonner(); ecr.bloquerEcritures(false); useDb(memoryDb()); setState({ ...DEFAULTS, onboarded: true }); await ecr.toutEcrit(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('grossesse', () => {
  test('G1 : un saignement pendant la grossesse alerte et n’est jamais noté comme des règles', async () => {
    startPregnancy(ago(70), 'regles');
    await saigner();
    await waitFor(() => expect(document.querySelector('[role=dialog]')!.textContent).toMatch(/vu sans attendre.*118/s));
    expect(document.querySelector('[role=dialog]')!.textContent).not.toMatch(/SAMU|119/);
    expect(getState().entries).toHaveLength(0);
    await bouton(/^Noter ce saignement/);
    await waitFor(() => expect(getState().entries[0]).toMatchObject({ kind: 'saignement', label: 'Saignement pendant la grossesse' }));
    await waitFor(() => expect(window.location.pathname).toBe('/aide/signes'));
  });
  test('G1 : le formulaire Règles alerte aussi, et fermer la fenêtre ne note rien', async () => {
    startPregnancy(ago(70), 'regles');
    const { container } = ouvrir('/saisie/regles');
    await waitFor(() => expect(find(container, 'button', /^Moyen/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /^Enregistrer/));
    await bouton(/^Annuler/); expect(getState().entries).toHaveLength(0);
  });
  test('G3 : enceinte, aucune règle prévue ni rappelée', () => {
    addEntries([...serie(75), ...serie(47), ...serie(19)]);
    expect(getAnalysis().nextStart).not.toBeNull();
    startPregnancy(ago(19), 'regles');
    const a = getAnalysis(); expect(a).toMatchObject({ bloque: 'grossesse', nextStart: null, fertile: null, delayDays: 0 });
    expect(planReminders({ regles: true, humeur: false, eau: false }, a, ago(0), '08:00')).toEqual([]);
  });
  test('cas 29 : quitter la grossesse demande ce qu’elle devient ; « par erreur » rend le cycle', async () => {
    addEntries(serie(40)); startPregnancy(ago(40), 'regles');
    const { container } = ouvrir('/objectif');
    await waitFor(() => expect(find(container, 'button', /^Suivre mon cycle/)).toBeTruthy());
    fireEvent.click(find(container, 'button', /^Suivre mon cycle/)); fireEvent.click(find(container, 'a', /^Continuer/));
    await bouton(/^Je l’avais notée par erreur/); await bouton(/^Retirer/);
    await waitFor(() => expect(getState()).toMatchObject({ lmp: null, mode: 'cycle' }));
    expect(getAnalysis().lastStart).toBe(ago(40));
  });
  test('grossesse notée par erreur : les saignements notés peuvent redevenir des règles', () => {
    addEntries(serie(40)); startPregnancy(ago(40), 'regles');
    addEntries([{ date: ago(5), kind: 'saignement', label: 'Saignement pendant la grossesse', detail: '' }]);
    cancelPregnancy(true); expect(getAnalysis().lastStart).toBe(ago(5));
  });
  test('cas 24 et 28 : moins de 4 semaines, puis terme dépassé', async () => {
    startPregnancy(ago(20), 'regles');
    const r = ouvrir('/tabs/accueil'); await waitFor(() => expect(r.container.querySelector('h1')!.textContent).toContain('Moins de 4 semaines'));
    expect(r.container.textContent).toContain('À prendre dès maintenant'); cleanup();
    setState({ lmp: ago(41 * 7) });
    const q = ouvrir('/tabs/accueil'); await waitFor(() => expect(q.container.textContent).toContain('Le terme est dépassé'));
  });
  test('cas 23 : cycles de 35 jours, terme décalé de 7 jours', async () => {
    addEntries([...serie(105 + 40), ...serie(70 + 40), ...serie(35 + 40), ...serie(40)]);
    setState({ mode: 'grossesse' });
    // le cycle n'est pas affiché en grossesse, mais il sert encore à ajuster le terme
    const { container } = ouvrir('/tabs/accueil');
    fireEvent.click(await waitFor(() => { const b = find(container, 'button', /^Indiquer mes dates/); expect(b).toBeTruthy(); return b; }));
    await bouton(/^Mes dernières règles/); await date(/dernières règles/, ago(40), /^Continuer/);
    await waitFor(() => expect(getState()).toMatchObject({ lmp: ago(33), termeSource: 'regles', termeDecalage: 7 }));
  });
  test('cas 30 : une nouvelle grossesse repart sans les anciens rendez-vous, gardés dans leur dossier', () => {
    startPregnancy(ago(500), 'regles'); setState({ rdv: [{ id: 1, titre: 'Échographie', date: ago(400), fait: true }], questions: ['?'] });
    endPregnancy(ago(225), 'naissance'); startPregnancy(ago(30), 'regles');
    expect(getState().rdv).toEqual([]); expect(getState().grossesses[0]).toMatchObject({ lmp: ago(500), fin: ago(225), issue: 'naissance', rdv: [{ titre: 'Échographie' }], questions: ['?'] });
  });
});

describe('naissance et perte', () => {
  test('G2 : la naissance d’un deuxième enfant ouvre une fiche neuve', async () => {
    setState({ naissance: ago(900), vaccins: { bcg: ago(899) }, mesures: [{ id: 1, date: ago(100), kg: 11, cm: null }], enfantId: 1 });
    startPregnancy(ago(280), 'regles');
    const { container } = ouvrir('/grossesse/naissance');
    fireEvent.click(await waitFor(() => { const b = find(container, 'a', /^Mon bébé est né/); expect(b?.dataset.h).toBe('1'); return b; }));
    await date(/naissance/, ago(1), /^Enregistrer/);
    await waitFor(() => expect(getState()).toMatchObject({ mode: 'naissance', naissance: ago(1), vaccins: {}, mesures: [], lmp: null }));
    expect(getState().enfants[0]).toMatchObject({ naissance: ago(900), vaccins: { bcg: ago(899) } });
  });
  test('cas 31 : une naissance avant 22 semaines est signalée avant d’être gardée', async () => {
    startPregnancy(ago(100), 'regles');
    const { container } = ouvrir('/grossesse/naissance');
    fireEvent.click(await waitFor(() => { const b = find(container, 'a', /^Mon bébé est né/); expect(b?.dataset.h).toBe('1'); return b; }));
    await date(/naissance/, ago(1), /^Enregistrer/);
    await waitFor(() => expect(document.body.textContent).toContain('avant 22 semaines')); expect(getState().naissance).toBeNull();
  });
  test('G5 : les saignements après l’accouchement ne sont pas des règles, puis les règles reviennent', async () => {
    setState({ mode: 'naissance', naissance: ago(10) }); await saigner();
    await waitFor(() => expect(getState().entries[0]).toMatchObject({ kind: 'saignement', label: 'Saignement après l’accouchement' }));
    expect(getAnalysis()).toMatchObject({ bloque: 'naissance', nextStart: null });
    cleanup(); setState({ ...DEFAULTS, naissance: ago(70), mode: 'cycle' }); await saigner();
    await waitFor(() => expect(getAnalysis()).toMatchObject({ bloque: null, lastStart: ago(0) }));
  });
  test('anciennes données : des règles notées dans les 8 semaines ne comptent pas, sauf confirmation', () => {
    addEntries(serie(300)); setState({ naissance: ago(60), mode: 'cycle' }); addEntries(serie(55));
    expect(getAnalysis().bloque).toBe('naissance'); // cas 32 : plus de « 272 jours de retard »
    setState({ natures: { [ago(20)]: 'regles' } }); addEntries(serie(20)); expect(getAnalysis().lastStart).toBe(ago(20));
  });
  test('cas 37 et 38 : perte datée, ses saignements ne sont pas des règles, aucune prévision', async () => {
    addEntries(serie(70)); startPregnancy(ago(70), 'regles');
    const { container } = ouvrir('/perte');
    fireEvent.click(await waitFor(() => { const x = container.querySelector<HTMLInputElement>('label input[type=checkbox]'); expect(x).toBeTruthy(); return x!; }));
    fireEvent.click(find(container, 'a', /^Confirmer mes choix/)); await date(/Quand/, ago(6), /^Continuer/);
    await waitFor(() => expect(getState()).toMatchObject({ perte: { date: ago(6) }, mode: 'cycle', lmp: null })); cleanup();
    await saigner(); await waitFor(() => expect(getState().entries.at(-1)).toMatchObject({ kind: 'saignement', label: 'Saignement après une perte' }));
    expect(getAnalysis()).toMatchObject({ bloque: 'perte', nextStart: null });
    expect(resumeCycle(getAnalysis(), ago(0)).carte.join()).not.toMatch(/bébé|félicit/i);
  });
  test('cas 39 : décès d’un enfant, tout s’arrête en une étape', async () => {
    setState({ mode: 'naissance', naissance: ago(20), rappels: { 'rappel:Vaccins du bébé': true } });
    const { container } = ouvrir('/tabs/accueil');
    fireEvent.click(await waitFor(() => { const b = find(container, 'button', /^Mes enfants/); expect(b).toBeTruthy(); return b; }));
    await bouton(/^Arrêter le suivi/); await bouton(/^Mon enfant est décédé/); await bouton(/^Je préfère ne pas préciser/);
    await waitFor(() => expect(getState()).toMatchObject({ naissance: null, mode: 'cycle', masquerBebe: true, perte: { type: 'enfant', imprecise: true }, rappels: { 'rappel:Vaccins du bébé': false } }));
    await waitFor(() => expect(window.location.pathname).toBe('/perte/ressenti'));
    expect(getAnalysis().bloque).toBe('naissance'); // l'accouchement a eu lieu : pas de prévision avant le retour des règles
  });
});

describe('cycle et contraception', () => {
  test('cas 5 et 6 : la question est posée sur l’accueil, la réponse change le calcul', async () => {
    addEntries([...serie(48), ...serie(29), ...serie(10)]);
    expect(getAnalysis().lastStart).toBe(ago(48 - 38)); // 19 jours puis 38 : l'écart de 19 attend une réponse
    const { container } = ouvrir('/tabs/accueil');
    fireEvent.click(await waitFor(() => { const b = find(container, '[data-carte] button', /^Oui, mes règles/); expect(b).toBeTruthy(); return b; }));
    await waitFor(() => expect(getAnalysis().cycles).toEqual([19, 19]));
    expect(find(container, '[data-carte]', /était-ce le début/)).toBeFalsy();
  });
  test('cas 13 : flux très abondant, une question, un conseil, et « Annuler » retire tout', async () => {
    const { container } = ouvrir('/saisie/regles');
    await waitFor(() => expect(find(container, 'button', /^Abondant/)).toBeTruthy());
    fireEvent.click(find(container, 'button', /^Abondant/)); fireEvent.click(find(container, 'a', /^Enregistrer/));
    expect(getState().entries).toHaveLength(1); // gardé avant même la réponse
    await bouton(/^Oui/); await waitFor(() => expect(document.body.textContent).toContain('Voyez un soignant aujourd’hui'));
    expect(getState().entries.map((e) => e.detail)).toEqual(['Flux abondant', 'Saignement très abondant']);
    undoLast(); expect(getState().entries).toHaveLength(0);
  });
  test('G4 : l’injection se choisit dans Moi ; ni fertilité ni retard ensuite', async () => {
    addEntries([...serie(130), ...serie(102), ...serie(74), ...serie(46)]);
    expect(getAnalysis().delayDays).toBeGreaterThan(0);
    const { container } = ouvrir('/tabs/moi');
    fireEvent.click(await waitFor(() => { const b = find(container, 'a', /^Ma contraception/); expect(b).toBeTruthy(); return b; }));
    await bouton(/^Injection/); await date(/dernière injection/, ago(30), /^Continuer/); await date(/prochaine injection/, iso(addDays(today(), 60)), /^Enregistrer/); await bouton(/^Annuler/);
    await waitFor(() => expect(getAnalysis()).toMatchObject({ bloque: 'hormones', delayDays: 0, fertile: null }));
    await waitFor(() => expect(find(container, 'a', /^Ma contraception/).textContent).toContain('Injection'));
  });
  test('cas 18 : « Avoir un bébé » est un vrai mode', async () => {
    addEntries([...serie(90), ...serie(62), ...serie(34), ...serie(6)]);
    const { container } = ouvrir('/objectif');
    await waitFor(() => expect(find(container, 'button', /^Avoir un bébé/)).toBeTruthy());
    fireEvent.click(find(container, 'button', /^Avoir un bébé/)); fireEvent.click(find(container, 'a', /^Continuer/));
    await waitFor(() => expect(getState().mode).toBe('conception')); cleanup();
    const r = ouvrir('/tabs/accueil'); await waitFor(() => expect(r.container.textContent).toMatch(/Jours favorables : du/)); cleanup();
    const s = ouvrir('/saisie'); fireEvent.click(await waitFor(() => { const b = find(s.container, 'a', /^Test d’ovulation/); expect(b).toBeTruthy(); return b; }));
    await bouton(/^Positif/); await waitFor(() => expect(getAnalysis().parTest).toBe(true));
  });
  test('cas 20 : rapport non protégé, information puis contraception d’urgence notée discrètement', async () => {
    setState({ intimite: true });
    const { container } = ouvrir('/saisie');
    fireEvent.click(await waitFor(() => { const b = find(container, 'a', /^Intimité/); expect(b).toBeTruthy(); return b; }));
    await bouton(/^Non protégé/); await bouton(/^Noter une contraception d’urgence/);
    await waitFor(() => expect(getState().entries.map((e) => [e.kind, e.detail])).toEqual([['intimite', 'Non protégé'], ['intimite', 'Contraception d’urgence']]));
  });
  test('calendrier : un saignement entre les règles n’est pas coloré comme des règles et se corrige', async () => {
    addEntries([...serie(14, 4), ...serie(0, 1)]);
    const { container } = ouvrir('/tabs/calendrier');
    const b = await waitFor(() => { const x = find(container, '[data-nv] button', /^Mes règles$/); expect(x).toBeTruthy(); return x; });
    expect(container.textContent).toContain('Saignement entre les règles');
    fireEvent.click(b); await waitFor(() => expect(getAnalysis().lastStart).toBe(ago(0)));
  });
  test('tendances : aucun cycle à cheval sur une grossesse', () => {
    addEntries([...serie(100), ...serie(40)]); setState({ perte: { date: ago(70) } });
    expect(getHistorique().periodes.map((p) => p.ecart)).toEqual([null, null]);
  });
});

describe('données', () => {
  test('les données d’une ancienne version se relisent sans conversion', async () => {
    const db = memoryDb(); useDb(db);
    await db.setSetting('migrated', '1'); await db.setSetting('mode', '"naissance"'); await db.setSetting('naissance', JSON.stringify(ago(30))); await db.setSetting('vaccins', JSON.stringify({ bcg: ago(29) }));
    expect(await loadState()).toBe(true); expect(getState()).toMatchObject({ enfants: [], grossesses: [], contraception: null, vaccins: { bcg: ago(29) } });
  });
  test('sauvegarde : tout est repris ; une ancienne sauvegarde n’est pas mélangée aux données présentes', async () => {
    setState({ contraception: { methode: 'implant', debut: ago(9) }, etape: 'transition', grossesses: [{ lmp: ago(500), fin: ago(220), issue: 'naissance', bebes: 1, rdv: [], questions: [] }] });
    const r = readBackup(buildBackup([], getState() as never, 'n'))!;
    expect(r.reglages).toMatchObject({ contraception: { methode: 'implant' }, etape: 'transition' });
    await restoreData([], { prenom: 'Awa' }); expect(getState()).toMatchObject({ prenom: 'Awa', contraception: null, etape: null, grossesses: [] });
  });
  test('rapport : saignements et contraception, en anglais aussi', () => {
    const r = buildReport({ today: ago(0), analysis: getAnalysis(), periods: [], symptoms: [], moods: [], pregnancyWeek: null, contraception: 'Implant', bleedings: [{ date: '2026-12-02', detail: 'Saignement pendant la grossesse · Flux léger' }] });
    const l = r.sections.flatMap((s) => [s.titre, ...s.lignes]); expect(l).toContain('Contraception : Implant'); expect(l.filter((x) => traduire(x) === null)).toEqual([]);
  });
  test('textes composés traduits en anglais', () => {
    const t = ['Règles attendues entre le 4 janvier et le 8 janvier.', 'Retard de 3 jours', 'encore 3 jours environ', '12–16 jours', 'jour 2', 'Le 4 janvier : était-ce le début de vos règles ?', 'et 3 jours · 2e trimestre · terme estimé : avril 2027 · jumeaux', 'Jour 12 avec votre bébé', 'Jour 12 avec Awa', '8 mois avec Awa', 'Né avant terme (terme prévu le 4 janvier). Âge corrigé : environ 3 semaines.', 'Jours favorables : du 4 janvier au 9 janvier', 'Température : 36,6 °C'];
    expect(t.map(traduire).filter((x) => x === null || /[éèà]|jour|règles/.test(x))).toEqual([]);
  });
});
