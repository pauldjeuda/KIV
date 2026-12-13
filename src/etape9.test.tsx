import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { getState, setState } from './data/store';
import { TITLES } from './screens';

beforeEach(() => setState({ sageFemme: '', masquerBebe: false, mode: 'cycle', entries: [] }));
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;

describe('plus aucun « Bientôt disponible » dans les écrans réels', () => {
  test('les cartes « À lire » de l’accueil ouvrent un article', async () => {
    window.history.pushState({}, '', '/tabs/accueil');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Respirer/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /^Respirer/));
    await waitFor(() => expect(document.body.textContent).toContain('Respirer 5 minutes'));
    expect(document.body.textContent).not.toContain('Bientôt disponible');
  });
  test('« Parler à une sage-femme » garde le numéro puis propose appel ou SMS', async () => {
    window.history.pushState({}, '', '/aide/soutien');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Parler à une sage-femme/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /^Parler à une sage-femme/));
    const ta = await waitFor(() => { const t = document.querySelector('[role=dialog] textarea'); expect(t).toBeTruthy(); return t as HTMLTextAreaElement; });
    fireEvent.change(ta, { target: { value: '6 12 34 56 78' } });
    fireEvent.click(find(document.body, '[role=dialog] button', /^Enregistrer$/));
    await waitFor(() => expect(getState().sageFemme).toBe('+237612345678'));
    await waitFor(() => expect(find(document.body, '[role=dialog] button', /^Appeler$/)).toBeTruthy());
    expect(document.body.textContent).not.toMatch(/SAMU|119/);
  });
  test('le titre de chaque écran existe', () => { expect(Object.keys(TITLES).length).toBeGreaterThan(40); });
});
