import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { addEntries, getState, setState, visibleEntries } from './data/store';
import { iso, today } from './data/dates';

beforeEach(() => setState({ intimite: false, entries: [] }));
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;

describe('suivi de l\'activité sexuelle', () => {
  test('désactivé par défaut : aucune tuile Intimité', async () => {
    window.history.pushState({}, '', '/saisie');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Note$/)).toBeTruthy());
    expect(find(container, 'a', /^Intimité$/)).toBeUndefined();
  });
  test('l\'interrupteur de Confidentialité l\'active', async () => {
    window.history.pushState({}, '', '/tabs/moi/confidentialite');
    const { container } = render(<App />);
    const cb = await waitFor(() => { const i = find(container, 'label', /^Suivre l.activité sexuelle/)?.querySelector('input'); expect(i).toBeTruthy(); return i!; });
    expect(cb.checked).toBe(false);
    fireEvent.click(cb);
    expect(getState().intimite).toBe(true);
  });
  test('activé : la saisie est enregistrée mais reste discrète', async () => {
    setState({ intimite: true });
    window.history.pushState({}, '', '/saisie');
    const { container } = render(<App />);
    const tile = await waitFor(() => { const t = find(container, 'a', /^Intimité$/); expect(t).toBeTruthy(); return t; });
    fireEvent.click(tile);
    const btn = await waitFor(() => { const b = find(document.body, '[role=dialog] button', /^Non protégé$/); expect(b).toBeTruthy(); return b; });
    fireEvent.click(btn);
    await waitFor(() => expect(getState().entries[0]).toMatchObject({ kind: 'intimite', detail: 'Non protégé', date: iso(today()) }));
  });
  test('désactivé : les saisies existantes sont masquées, même à l\'export', () => {
    addEntries([{ date: iso(today()), kind: 'intimite', label: 'Intimité', detail: 'Protégé' }, { date: iso(today()), kind: 'note', label: 'Note', detail: 'x' }]);
    expect(visibleEntries()).toHaveLength(1);
    setState({ intimite: true });
    expect(visibleEntries()).toHaveLength(2);
  });
  test('l\'accueil ne montre jamais une saisie d\'intimité', async () => {
    setState({ intimite: true });
    addEntries([{ date: iso(today()), kind: 'intimite', label: 'Intimité', detail: 'Protégé' }]);
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('notez vos règles'));
    expect(container.textContent).not.toContain('VOTRE DERNIÈRE SAISIE');
  });
});
