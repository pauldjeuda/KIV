// Corrections des lots 1 et 2 : chaque test reproduit un défaut de l'audit.
import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import BaseIllisible from './components/BaseIllisible';
import { memoryDb, useDb, type KivaDb } from './data/db';
import * as ecr from './data/ecritures';
import { DEFAULTS, addEntries, editEntry, getAnalysis, getState, loadState, restoreData, setState, undoLast, wipeState } from './data/store';
import { addDays, iso, today } from './data/dates';
import { buildExport } from './domain/exporter';
import { buildBackup, readBackup } from './domain/backup';
import { detailRegles, fusionnerRegles } from './domain/regles';
import { reperesBebe } from './content/semaines';
import { traduire } from './i18n/traduire';

const ago = (n: number) => iso(addDays(today(), -n));
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const regle = (date: string, x = {}) => ({ date, kind: 'regles' as const, label: 'Règles', detail: '', ...x });
const ouvrir = (path: string) => { window.history.pushState({}, '', path); return render(<App />); };
let db: KivaDb;
beforeEach(async () => { await ecr.abandonner(); ecr.bloquerEcritures(false); db = memoryDb(); useDb(db); setState({ ...DEFAULTS }); await ecr.toutEcrit(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('lot 1 : données', () => {
  test('restauration : une saisie modifiée retrouve sa valeur dans la base, pas seulement à l’écran', async () => {
    addEntries([{ date: ago(3), kind: 'note', label: 'Note', detail: 'original' }]);
    const copie = getState().entries.map((e) => ({ ...e }));
    editEntry(copie[0].id, { detail: 'modifié' });
    addEntries([{ date: ago(1), kind: 'note', label: 'Note', detail: 'en trop' }]);
    expect(await restoreData(copie, { prenom: 'Awa' })).toBe(true);
    expect((await db.listEntries()).map((e) => e.detail)).toEqual(['original']);
    await loadState();
    expect(getState().entries.map((e) => e.detail)).toEqual(['original']); expect(getState().prenom).toBe('Awa');
  });
  test('restauration impossible : rien ne change', async () => {
    addEntries([{ date: ago(3), kind: 'note', label: 'Note', detail: 'actuel' }]); await ecr.toutEcrit();
    db.replaceAll = async () => { throw new Error('disque plein'); }; vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await restoreData([], {})).toBe(false);
    expect(getState().entries).toHaveLength(1); expect(await db.listEntries()).toHaveLength(1);
  });
  test('base illisible : signalée, et aucune écriture n’est permise ; réessayer marche ensuite', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    addEntries([{ date: ago(3), kind: 'note', label: 'Note', detail: 'précieux' }]); await ecr.toutEcrit();
    const lire = db.listEntries; db.listEntries = async () => { throw new Error('illisible'); };
    expect(await loadState()).toBe(false);
    setState({ prenom: 'X', entries: [] }); await ecr.toutEcrit();
    db.listEntries = lire;
    expect(await db.listEntries()).toHaveLength(1); expect(await db.getSetting('prenom')).not.toBe('"X"');
    expect(await loadState()).toBe(true); expect(getState().entries[0].detail).toBe('précieux');
  });
  test('écran « Vos données ne s’ouvrent pas » : bouton Réessayer', async () => {
    const f = vi.fn(async () => undefined);
    const { container } = render(<BaseIllisible reessayer={f} />);
    fireEvent.click(find(container, 'button', /^Réessayer/));
    await waitFor(() => expect(container.textContent).toContain('toujours pas')); expect(f).toHaveBeenCalledOnce();
  });
  test('écriture en échec : bandeau affiché, puis « Réessayer » enregistre dans l’ordre', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    ouvrir('/tabs/accueil');
    const vrai = db.addEntries; db.addEntries = async () => { throw new Error('disque plein'); };
    addEntries([{ date: ago(1), kind: 'note', label: 'Note', detail: 'a' }]); addEntries([{ date: ago(0), kind: 'note', label: 'Note', detail: 'b' }]);
    await waitFor(() => expect(document.body.textContent).toContain('ne sont pas encore enregistrées'));
    db.addEntries = vrai;
    fireEvent.click(find(document.querySelector('[data-ecriture]')!, 'button', /Réessayer/));
    await waitFor(() => expect(document.querySelector('[data-ecriture]')).toBeNull());
    expect((await db.listEntries()).map((e) => e.detail)).toEqual(['a', 'b']);
  });
  test('tout effacer : une écriture en attente ne ressuscite pas les données', async () => {
    addEntries([{ date: ago(1), kind: 'note', label: 'Note', detail: 'a' }]);
    await wipeState(); await ecr.toutEcrit();
    expect(await db.listEntries()).toHaveLength(0);
  });
  test('règles : un seul enregistrement par jour, le détail déjà noté est conservé, et l’annulation le remet', () => {
    addEntries([regle(ago(2), { detail: 'Flux abondant · brun', flux: 'abondant' })]);
    addEntries([regle(ago(2), { detail: 'caillots : petits' }), regle(ago(1))]);
    const e = getState().entries.filter((x) => x.date === ago(2));
    expect(e).toHaveLength(1); expect(e[0]).toMatchObject({ detail: 'Flux abondant · brun · caillots : petits', flux: 'abondant' });
    undoLast();
    expect(getState().entries).toHaveLength(1); expect(getState().entries[0].detail).toBe('Flux abondant · brun');
  });
  test('« Mes règles ont commencé » deux fois : pas de doublon', async () => {
    addEntries([regle(ago(0))]);
    const { container } = ouvrir('/saisie');
    await waitFor(() => expect(find(container, 'a', /^Mes règles ont commencé/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /^Mes règles ont commencé/));
    expect(getState().entries).toHaveLength(1);
    await waitFor(() => expect(document.body.textContent).toContain('déjà notées'));
  });
  test('au démarrage, les anciens doublons identiques sont retirés, les autres saisies restent', async () => {
    const e = { date: ago(2), kind: 'regles' as const, label: 'Règles', detail: 'Flux moyen', flux: 'moyen' as const };
    await db.addEntries([{ ...e, id: 1 }, { ...e, id: 2 }, { ...e, id: 3, detail: 'Flux moyen · brun' }, { id: 4, date: ago(2), kind: 'note', label: 'Note', detail: 'x' }, { id: 5, date: ago(2), kind: 'note', label: 'Note', detail: 'x' }]);
    await loadState();
    expect(getState().entries.map((x) => x.id)).toEqual([1, 3, 4, 5]);
  });
  test('export : ni compte, ni proches, ni code, ni texte privé', () => {
    const t = buildExport([], { compte: { email: 'a@b.cm', uid: 'U1' }, contacts: [{ tel: '+237611' }], sageFemme: '+237622', code: true, ressenti: 'secret', mode: 'cycle' }, 'n');
    expect(t).not.toMatch(/a@b|U1|237|secret|"code"/); expect(t).toContain('"mode"');
  });
  test('sauvegarde : le numéro de la sage-femme est inclus', () => {
    expect(readBackup(buildBackup([], { sageFemme: '+237622' }, 'n'))!.reglages).toEqual({ sageFemme: '+237622' });
  });
  test('perte avec un enfant déjà suivi : la personne choisit, son suivi n’est pas effacé d’office', async () => {
    setState({ mode: 'grossesse', lmp: ago(70), naissance: ago(700), vaccins: { bcg: ago(699) } });
    const { container } = ouvrir('/perte');
    const b = await waitFor(() => { const x = container.querySelectorAll<HTMLInputElement>('label input[type=checkbox]'); expect(x).toHaveLength(3); return x[0]; });
    fireEvent.click(b); fireEvent.click(find(container, 'a', /^Confirmer mes choix/));
    await waitFor(() => expect(find(document.body, 'button', /^Je préfère ne pas préciser/)).toBeTruthy()); fireEvent.click(find(document.body, 'button', /^Je préfère ne pas préciser/));
    await waitFor(() => expect(find(document.body, 'button', /^Garder son suivi/)).toBeTruthy());
    expect(getState().perte).toBeNull();
    fireEvent.click(find(document.body, 'button', /^Garder son suivi/));
    await waitFor(() => expect(getState().perte).not.toBeNull());
    expect(getState().naissance).toBe(ago(700)); expect(getState().lmp).toBeNull();
  });
  test('le logo n’ouvre plus la démo, et la démo n’a plus d’action sur les données', async () => {
    const { container } = ouvrir('/tabs/accueil');
    const logo = await waitFor(() => { const l = container.querySelector('svg[aria-label="Kiva"]'); expect(l).toBeTruthy(); return l!; });
    fireEvent.pointerDown(logo); await new Promise((r) => setTimeout(r, 900));
    expect(window.location.pathname).toBe('/tabs/accueil'); cleanup();
    const d = ouvrir('/demo'); await waitFor(() => expect(d.container.textContent).toContain('tous les écrans'));
    expect(d.container.textContent).not.toMatch(/Effacer/);
  });
});

describe('lot 2 : rien d’inventé', () => {
  test('symptômes : la douleur n’est notée que si le curseur a été touché', async () => {
    const { container } = ouvrir('/saisie/symptomes');
    await waitFor(() => expect(container.textContent).toContain('Non notée'));
    fireEvent.click(find(container, 'button', /^Crampes/)); fireEvent.click(find(container, 'a', /^Enregistrer/));
    expect(getState().entries[0].detail).toBe('Crampes'); cleanup(); setState({ entries: [] });
    const r = ouvrir('/saisie/symptomes');
    const range = await waitFor(() => { const x = r.container.querySelector<HTMLInputElement>('input[type=range]'); expect(x).toBeTruthy(); return x!; });
    fireEvent.input(range, { target: { value: '7' } });
    fireEvent.click(find(r.container, 'button', /^Crampes/)); fireEvent.click(find(r.container, 'a', /^Enregistrer/));
    expect(getState().entries[0].detail).toBe('Crampes · douleur 7/10');
  });
  test('règles : flux, couleur et caillots facultatifs ; un choix se retire en le touchant de nouveau', async () => {
    const { container } = ouvrir('/saisie/regles');
    await waitFor(() => expect(find(container, 'button', /^Abondant/)).toBeTruthy());
    for (const n of [/^Traces/, /^Moyen/, /^Rouge vif/, /^Aucun/]) expect(find(container, 'button', n).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(find(container, 'button', /^Abondant/)); fireEvent.click(find(container, 'button', /^Brun/)); fireEvent.click(find(container, 'button', /^Brun/));
    fireEvent.click(find(container, 'a', /^Enregistrer/));
    expect(getState().entries[0]).toMatchObject({ detail: 'Flux abondant', flux: 'abondant' });
  });
  test('règles sans précision : comptées dans le cycle, sans flux inventé', async () => {
    addEntries([regle(ago(2))]);
    expect(getState().entries[0].flux).toBeUndefined(); expect(getAnalysis().lastStart).toBe(ago(2));
    const { container } = ouvrir('/tabs/accueil');
    await waitFor(() => expect(container.querySelector('[data-saisie]')).toBeTruthy());
    expect(container.querySelector('[data-saisie]')!.textContent).not.toMatch(/Flux/);
  });
  test('une note contenant du HTML est affichée comme du texte', async () => {
    addEntries([{ date: ago(0), kind: 'note', label: 'Note', detail: '<img src=x onerror=1>' }]);
    const { container } = ouvrir('/tabs/accueil');
    await waitFor(() => expect(container.querySelector('[data-saisie]')).toBeTruthy());
    expect(container.querySelector('[data-saisie] img')).toBeNull();
  });
  test('durée des règles : la vôtre, pas toujours 5 jours ; un seul jour noté ou des règles en cours ne comptent pas', () => {
    addEntries([60, 32].flatMap((n) => [0, 1, 2, 3, 4, 5, 6].map((k) => regle(ago(n - k)))));
    expect(getAnalysis()).toMatchObject({ periodLength: 7, periodIsDefault: false });
    addEntries([regle(ago(1)), regle(ago(0))]);
    expect(getAnalysis().periodLength).toBe(7);
    setState({ entries: [] }); addEntries([regle(ago(40))]);
    expect(getAnalysis()).toMatchObject({ periodLength: 5, periodIsDefault: true });
  });
  test('« Votre bébé » et « Cette semaine » sans date : on demande la date, aucune semaine inventée', async () => {
    setState({ mode: 'grossesse' });
    for (const p of ['/grossesse/bebe', '/grossesse/semaine']) {
      const { container } = ouvrir(p);
      await waitFor(() => expect(container.textContent).toContain('Indiquez vos dates'));
      expect([...container.querySelectorAll('h1, h1 + p')].map((e) => e.textContent).join()).not.toMatch(/\d+ SA/); cleanup();
    }
  });
  test('après 42 semaines : on demande si l’accouchement a eu lieu', async () => {
    setState({ mode: 'grossesse', lmp: ago(47 * 7) });
    const { container } = ouvrir('/tabs/accueil');
    await waitFor(() => expect(container.textContent).toContain('Avez-vous accouché ?'));
    expect(container.querySelector('h1')!.textContent).not.toMatch(/47/);
    expect(find(container, 'button', /^Mon bébé est né/)).toBeTruthy();
    expect(container.textContent).toContain('0 élément sur 10 prêts');
  });
  test('à 42 semaines, on compte encore', async () => {
    setState({ mode: 'grossesse', lmp: ago(42 * 7 + 6) });
    const { container } = ouvrir('/tabs/accueil');
    await waitFor(() => expect(container.querySelector('h1')!.textContent).toContain('42 semaines'));
  });
  test('image et repères du bébé suivent la semaine', async () => {
    const vu = async (w: number) => { setState({ mode: 'grossesse', lmp: ago(w * 7), semaineVue: null }); const { container } = ouvrir('/grossesse/bebe'); await waitFor(() => expect(container.textContent).toContain(`Votre bébé à ${w} SA`)); const i = container.querySelector<HTMLImageElement>('[data-nv] img')!; const r = [i.parentElement!.style.display, i.getAttribute('src'), container.textContent!]; cleanup(); return r; };
    const [a, b, c] = [await vu(10), await vu(22), await vu(36)];
    for (const x of [a, b, c]) expect(x[0]).toBe('block'); expect(new Set([a[1], b[1], c[1]]).size).toBe(3); // un dessin par semaine
    expect(a[2]).not.toContain('Cils et sourcils'); expect(b[2]).toContain('Cils et sourcils'); expect(c[2]).toContain('ouvre et ferme les yeux');
  });
  test('textes corrigés : aucune promesse fausse', async () => {
    for (const [p, non] of [['/compte', /Un compte les sauvegarde/], ['/etat/hors-ligne', /sera envoyé/], ['/recuperation', /ne peut pas être récupéré/]] as const) {
      const { container } = ouvrir(p); await waitFor(() => expect(container.querySelector('.kiva-screen')).toBeTruthy());
      expect(container.textContent).not.toMatch(non); cleanup();
    }
  });
});

describe('règles pures et traductions', () => {
  test('détail et fusion', () => {
    expect(detailRegles({})).toBe(''); expect(detailRegles({ fluxTexte: 'Moyen', caillots: 'Petits' })).toBe('Flux moyen · caillots : petits');
    expect(fusionnerRegles({ detail: 'Flux léger · brun', flux: 'leger' }, { detail: 'Flux abondant', flux: 'abondant' })).toEqual({ detail: 'Flux abondant · brun', flux: 'abondant' });
  });
  test('tout est traduit en anglais', () => {
    const t = ['Crampes · douleur 7/10', 'Flux abondant · brun · caillots : petits', 'Règles : Flux moyen · rosé', 'caillots : aucun', 'Non notée'];
    for (let w = 4; w <= 42; w++) { const r = reperesBebe(w); t.push(...r.visage, ...r.ouie); }
    expect(t.filter((x) => traduire(x) === null)).toEqual([]);
    expect(traduire('Flux abondant · brun · caillots : petits')).toBe('heavy flow · brown · clots: small');
  });
});
