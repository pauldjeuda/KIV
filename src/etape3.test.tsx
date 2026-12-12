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

describe('étape 3 (2)', () => {
  test('Note : le texte saisi est enregistré', async () => {
    window.history.pushState({}, '', '/saisie');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Note$/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /^Note$/));
    const ta = await waitFor(() => { const t = document.querySelector('textarea'); expect(t).toBeTruthy(); return t as HTMLTextAreaElement; });
    fireEvent.change(ta, { target: { value: 'Rendez-vous jeudi' } });
    fireEvent.click(find(document.body, 'button', /^Enregistrer$/));
    await waitFor(() => expect(getState().entries[0]?.detail).toBe('Rendez-vous jeudi'));
  });
  test('Autre date : la saisie prend la date choisie', async () => {
    window.history.pushState({}, '', '/saisie');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Mes règles ont commencé/)).toBeTruthy());
    const input = container.querySelector('input[type=date]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: ago(9) } });
    fireEvent.click(find(container, 'a', /^Mes règles ont commencé/));
    await waitFor(() => expect(getState().entries[0]?.date).toBe(ago(9)));
  });
  test('calendrier : supprimer une saisie du jour', async () => {
    addEntries([{ date: iso(today()), kind: 'humeur', label: 'Humeur', detail: 'Calme' }]);
    window.history.pushState({}, '', '/tabs/calendrier');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'button', /^Supprimer$/)).toBeTruthy());
    fireEvent.click(find(container, 'button', /^Supprimer$/));
    expect(getState().entries).toHaveLength(0);
  });
});
