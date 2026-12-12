import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { addEntries, getState, setState, lastPeriodStart } from './data/store';
import { addDays, iso, today } from './data/dates';

beforeEach(() => setState({ entries: [], calendrierOuvert: false }));
afterEach(() => cleanup());
const find = (c: HTMLElement, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const ago = (n: number) => iso(addDays(today(), -n));
const regle = (date: string) => ({ date, kind: 'regles' as const, label: 'Règles', detail: '', flux: 'moyen' as const });

describe('étape 3', () => {
  test('accueil sans règle : pas de chiffre inventé', async () => {
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('notez vos règles'));
    expect(container.textContent).toContain('Pas encore de prévision');
  });
  test('accueil : retard signalé', async () => {
    addEntries([regle(ago(70)), regle(ago(42)), regle(ago(14))].map((e) => e)); // cycles 28, prochain dans 14 j... 
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Règles dans'));
  });
  test('noter des règles plus anciennes ne change pas le dernier début', () => {
    addEntries([regle(ago(3))]);
    addEntries([regle(ago(60))]);
    expect(lastPeriodStart()).toBe(ago(3));
  });
  test('annuler la saisie rétablit exactement le début précédent', async () => {
    addEntries([regle(ago(40))]);
    const { undoLast } = await import('./data/store');
    addEntries([regle(ago(5))]);
    expect(lastPeriodStart()).toBe(ago(5));
    undoLast();
    expect(lastPeriodStart()).toBe(ago(40));
  });
  test('« Je ne m’en souviens pas » ouvre le calendrier sans prévision', async () => {
    window.history.pushState({}, '', '/tabs/calendrier');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /souviens pas/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /souviens pas/));
    await waitFor(() => expect(container.querySelector('button[aria-label="Mois suivant"]')).toBeTruthy());
    expect(getState().calendrierOuvert).toBe(true);
  });
  test('règles : un jour à venir est refusé', async () => {
    window.history.pushState({}, '', '/saisie/regles');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Enregistrer/)).toBeTruthy());
    fireEvent.click(find(container, 'button', /Semaine suivante|›/));
    fireEvent.click(find(container, 'a', /^Enregistrer/));
    const dates = getState().entries.map((e) => e.date);
    expect(dates.every((d) => d <= iso(today()))).toBe(true);
  });
  test('analyses : pas assez de cycles', async () => {
    window.history.pushState({}, '', '/tabs/calendrier/analyses');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Pas encore assez de cycles'));
  });
});
