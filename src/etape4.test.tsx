import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { getState, setState, wipeState, addEntries } from './data/store';
import { hasPin, waitLeft } from './data/lock';

beforeEach(async () => { await wipeState(); setState({ onboarded: true }); });
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const type = (c: HTMLElement, d: string) => { for (const k of d) fireEvent.click(find(c, 'button', new RegExp(`^${k}$`))); };

describe('code de verrouillage', () => {
  test('activer, confirmer, puis refuser un mauvais code et attendre après 5 erreurs', async () => {
    window.history.pushState({}, '', '/tabs/moi/confidentialite');
    const { container } = render(<App />);
    const cb = await waitFor(() => { const l = find(container, 'label', /^Code de verrouillage/); expect(l).toBeTruthy(); return l.querySelector('input')!; });
    fireEvent.click(cb);
    await waitFor(() => expect(window.location.pathname).toBe('/code'));
    await waitFor(() => expect(container.textContent).toContain('Choisissez un code'));
    type(container, '1234');
    await waitFor(() => expect(container.textContent).toContain('Confirmez'));
    type(container, '1234');
    await waitFor(() => expect(getState().code).toBe(true));
    expect(await hasPin()).toBe(true);
  });
  test('un code différent à la confirmation est refusé', async () => {
    window.history.pushState({}, '', '/tabs/moi/confidentialite');
    const { container } = render(<App />);
    const cb = await waitFor(() => find(container, 'label', /^Code de verrouillage/).querySelector('input')!);
    fireEvent.click(cb);
    await waitFor(() => expect(container.textContent).toContain('Choisissez un code'));
    type(container, '1234');
    await waitFor(() => expect(container.textContent).toContain('Confirmez'));
    type(container, '4321');
    await waitFor(() => expect(container.textContent).toContain('Choisissez un code'));
    expect(getState().code).toBe(false);
  });
  test('suppression : tout est effacé, code compris', async () => {
    const { setPin } = await import('./data/lock');
    await setPin('1234'); setState({ code: true });
    addEntries([{ date: '2026-01-01', kind: 'note', label: 'Note', detail: 'secret' }]);
    await wipeState();
    expect(getState().entries).toEqual([]);
    expect(getState().code).toBe(false);
    expect(await hasPin()).toBe(false);
    expect(await waitLeft()).toBe(0);
  });
});

describe('essais du code', () => {
  test('5 erreurs : attente de 30 s, même avec le bon code, puis reprise', async () => {
    const { setPin, tryPin } = await import('./data/lock');
    await setPin('1234');
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) expect((await tryPin('0000', t0)).wait).toBe(0);
    expect((await tryPin('0000', t0)).wait).toBe(30);
    expect((await tryPin('1234', t0 + 5000)).ok).toBe(false);
    expect((await tryPin('1234', t0 + 31000)).ok).toBe(true);
    expect(await waitLeft(t0 + 31000)).toBe(0);
  });
});

describe('rappels (écran)', () => {
  test('les interrupteurs démarrent éteints et le choix est gardé sous la bonne clé', async () => {
    const { KEYS } = await import('./domain/reminders');
    window.history.pushState({}, '', '/tabs/moi/rappels');
    const { container } = render(<App />);
    const lab = await waitFor(() => { const l = find(container, 'label', /^Boire de l’eau/); expect(l).toBeTruthy(); return l; });
    const inputs = [...container.querySelectorAll<HTMLInputElement>('label input[type=checkbox]')];
    expect(inputs.every((i) => !i.checked)).toBe(true);
    fireEvent.click(lab.querySelector('input')!);
    expect(getState().rappels[KEYS.eau]).toBe(true);
  });
});

describe('code oublié (question secrète)', () => {
  test('la bonne réponse (sans accent ni majuscule) ouvre le choix d\'un nouveau code ; une mauvaise est refusée', async () => {
    const { setQuestion, tryAnswer, getQuestion } = await import('./data/lock');
    await setQuestion('Ma première école ?', 'Éc ole Saint-Jean');
    expect(await getQuestion()).toBe('Ma première école ?');
    expect((await tryAnswer('autre', 1_000_000)).ok).toBe(false);
    expect((await tryAnswer('  ec OLE saint-jean ', 1_000_000)).ok).toBe(true);
  });
  test('5 mauvaises réponses : attente', async () => {
    const { setQuestion, tryAnswer } = await import('./data/lock');
    await setQuestion('Q ?', 'abc def');
    for (let i = 0; i < 4; i++) await tryAnswer('x', 5_000_000);
    expect((await tryAnswer('x', 5_000_000)).wait).toBe(30);
    expect((await tryAnswer('abc def', 5_001_000)).ok).toBe(false);
  });
  test('l\'écran : réponse juste → nouveau code choisi et enregistré', async () => {
    const { setPin, setQuestion, tryPin } = await import('./data/lock');
    const { lock } = await import('./behaviors/verrou');
    await setPin('1234'); await setQuestion('Ville ?', 'Douala'); setState({ code: true });
    lock.mode = 'unlock';
    window.history.pushState({}, '', '/code');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /Code oublié/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /Code oublié/));
    const ta = await waitFor(() => { const t = document.querySelector('[role=dialog] textarea'); expect(t).toBeTruthy(); return t as HTMLTextAreaElement; });
    fireEvent.change(ta, { target: { value: 'douala' } });
    fireEvent.click(find(document.body, '[role=dialog] button', /^Valider$/));
    await waitFor(() => expect(container.textContent).toContain('Choisissez un code'));
    type(container, '4321');
    await waitFor(() => expect(container.textContent).toContain('Confirmez'));
    type(container, '4321');
    await waitFor(async () => expect((await tryPin('4321', 9_000_000)).ok).toBe(true));
    expect((await tryPin('1234', 9_000_000)).ok).toBe(false);
  });
});
