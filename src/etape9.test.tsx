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
    await waitFor(() => expect(container.querySelectorAll('a[data-article]')).toHaveLength(5));
    const a = container.querySelector<HTMLElement>('a[data-article="cycle"]')!;
    expect(a.textContent).toContain('Pour bien commencer'); // la raison est toujours dite
    fireEvent.click(a);
    await waitFor(() => expect(document.querySelector('.kiva-screen h1, h1')).toBeTruthy());
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/explorer/article'));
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

describe('navigation : pas d’écran blanc au retour', () => {
  test('Explorer → article → retour → autre article : le texte change et la liste reste affichée', async () => {
    window.history.pushState({}, '', '/tabs/explorer');
    const { container } = render(<App />);
    const rows = async () => waitFor(() => { const r = [...container.querySelectorAll<HTMLElement>('button')].filter((b) => /min$/.test((b.textContent ?? '').trim())); expect(r.length).toBeGreaterThan(3); return r; });
    const premier = (await rows())[0];
    const t1 = premier.textContent ?? '';
    fireEvent.click(premier);
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/explorer/article'));
    await waitFor(() => expect(container.querySelector('h1')?.textContent).toBeTruthy());
    const back = [...container.querySelectorAll<HTMLElement>('a[aria-label=Retour]')].pop()!;
    fireEvent.click(back);
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/explorer'));
    const autre = (await rows())[3];
    expect(autre.textContent).not.toBe(t1);
    fireEvent.click(autre);
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/explorer/article'));
    const titre = (autre.textContent ?? '').split(/Cycle|Grossesse|Nutrition|Bien-être|Bébé|Santé intime/)[0];
    await waitFor(() => expect([...container.querySelectorAll('h1')].some((h) => (h.textContent ?? '').includes(titre.trim()))).toBe(true));
  });
});
