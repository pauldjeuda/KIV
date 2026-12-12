import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { addEntries, getState, setState, undoLast } from './data/store';
import { iso, today } from './data/dates';

beforeEach(() => setState({ entries: [] }));
afterEach(() => cleanup());

const find = (c: HTMLElement, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;

describe('saisie', () => {
  test('Enregistrer (humeur) ajoute une saisie et ouvre la confirmation', async () => {
    window.history.pushState({}, '', '/saisie/humeur');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Enregistrer/)).toBeTruthy());
    fireEvent.click(find(container, 'button', /Joyeuse/));
    fireEvent.click(find(container, 'a', /^Enregistrer/));
    await waitFor(() => expect(window.location.pathname).toBe('/saisie/enregistre'));
    expect(getState().entries).toHaveLength(1);
    expect(getState().entries[0]).toMatchObject({ kind: 'humeur', date: iso(today()) });
    expect(getState().entries[0].detail).toContain('Joyeuse');
  });

  test('Enregistrer sans symptôme ne crée rien', async () => {
    window.history.pushState({}, '', '/saisie/symptomes');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Enregistrer/)).toBeTruthy());
    // décoche les symptômes cochés par défaut dans la maquette
    container.querySelectorAll<HTMLElement>('button[aria-pressed=true]').forEach((b) => fireEvent.click(b));
    fireEvent.click(find(container, 'a', /^Enregistrer/));
    expect(getState().entries).toHaveLength(0);
    expect(window.location.pathname).toBe('/saisie/symptomes');
  });

  test('la saisie apparaît dans le calendrier et peut être annulée', async () => {
    addEntries([{ date: iso(today()), kind: 'humeur', label: 'Humeur', detail: 'Calme · énergie 3/5' }]);
    window.history.pushState({}, '', '/tabs/calendrier');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Calme · énergie 3/5'));
    undoLast();
    await waitFor(() => expect(container.textContent).toContain('Aucune saisie ce jour-là'));
  });
});
