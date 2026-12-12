import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { getState, setState } from './data/store';
import { addDays, iso, today } from './data/dates';

const ago = (n: number) => iso(addDays(today(), -n));
beforeEach(() => setState({ mode: 'grossesse', lmp: null, semaineVue: null, valise: [], rdv: [], questions: [] }));
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;

describe('grossesse', () => {
  test('sans date : on propose de l\'indiquer, aucune semaine inventée', async () => {
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Indiquer mes dates'));
    expect(container.textContent).not.toContain('22 semaines');
  });
  test('la semaine est calculée depuis les dernières règles', async () => {
    setState({ lmp: ago(22 * 7 + 3) });
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.querySelector('h1')!.textContent).toContain('22 semaines'));
    expect(container.textContent).toContain('2e trimestre');
    expect(container.textContent).toContain('banane plantain');
  });
  test('terme à 36 semaines : 3e trimestre et valise réelle', async () => {
    setState({ lmp: ago(36 * 7), valise: ['Couches', 'Carnet et examens'] });
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('2 éléments sur 10 prêts'));
    expect(container.querySelector('h1')!.textContent).toContain('36 semaines');
  });
  test('valise : les cases sont gardées', async () => {
    window.history.pushState({}, '', '/grossesse/naissance');
    const { container } = render(<App />);
    const l = await waitFor(() => { const x = find(container, 'label', /^Couches/); expect(x).toBeTruthy(); return x; });
    expect((l.querySelector('input') as HTMLInputElement).checked).toBe(false);
    fireEvent.click(l.querySelector('input')!);
    expect(getState().valise).toEqual(['Couches']);
    await waitFor(() => expect(container.textContent).toContain('Ma valise : 1 sur 10.'));
  });
  test('Semaine après semaine : toucher une semaine ouvre ce bébé-là', async () => {
    setState({ lmp: ago(20 * 7) });
    window.history.pushState({}, '', '/grossesse/semaines');
    const { container } = render(<App />);
    const c = await waitFor(() => { const x = find(container, 'a', /^30$/); expect(x).toBeTruthy(); return x; });
    fireEvent.click(c);
    await waitFor(() => expect(container.textContent).toContain('Votre bébé à 30 SA'));
    expect(getState().semaineVue).toBe(30);
  });
  test('Suivi : plus de rendez-vous inventé', async () => {
    window.history.pushState({}, '', '/grossesse/suivi');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Aucun rendez-vous noté'));
    expect(container.textContent).not.toContain('Mardi 15 décembre');
  });
});

describe('grossesse (suite)', () => {
  test('depuis l\'accueil, la semaine en cours est remise', async () => {
    setState({ lmp: ago(20 * 7), semaineVue: 30 });
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    const a = await waitFor(() => { const x = find(container, 'a', /Découvrir mon bébé/); expect(x).toBeTruthy(); return x; });
    fireEvent.click(a);
    await waitFor(() => expect(container.textContent).toContain('Votre bébé à 20 SA'));
  });
});
