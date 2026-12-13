import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { getState, setState } from './data/store';

beforeEach(() => setState({ contacts: [], prenom: '', rappels: {}, masquerBebe: false, mode: 'cycle', entries: [] }));
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const answer = async (v: string, btn = /^Continuer$|^Enregistrer$/) => {
  const ta = await waitFor(() => { const t = document.querySelector('[role=dialog] textarea'); expect(t).toBeTruthy(); return t as HTMLTextAreaElement; });
  fireEvent.change(ta, { target: { value: v } });
  fireEvent.click(find(document.body, '[role=dialog] button', btn));
};

describe('proches', () => {
  test('ajouter un contact, le garder, le supprimer', async () => {
    window.history.pushState({}, '', '/aide/proche');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Aucun contact pour l’instant'));
    fireEvent.click(find(container, 'a', /^Ajouter un contact/));
    await answer('Sœur'); await answer('6 12 34 56 78');
    await waitFor(() => expect(getState().contacts).toHaveLength(1));
    expect(getState().contacts[0]).toMatchObject({ nom: 'Sœur', tel: '+237612345678' });
    await waitFor(() => expect(container.textContent).toContain('+237612345678'));
    fireEvent.click(find(container, 'button', /^Supprimer$/));
    expect(getState().contacts).toHaveLength(0);
  });
  test('un numéro invalide est refusé', async () => {
    window.history.pushState({}, '', '/aide/proche');
    const { container } = render(<App />);
    await waitFor(() => expect(find(container, 'a', /^Ajouter un contact/)).toBeTruthy());
    fireEvent.click(find(container, 'a', /^Ajouter un contact/));
    await answer('Amie'); await answer('12');
    await new Promise((r) => setTimeout(r, 50));
    expect(getState().contacts).toHaveLength(0);
  });
});

describe('explorer', () => {
  test('la recherche filtre les articles embarqués', async () => {
    window.history.pushState({}, '', '/tabs/explorer');
    const { container } = render(<App />);
    const input = await waitFor(() => { const i = container.querySelector<HTMLInputElement>('input[type=search]'); expect(i).toBeTruthy(); return i!; });
    fireEvent.input(input, { target: { value: 'valise' } });
    await waitFor(() => expect(container.textContent).toContain('Préparer la valise de maternité'));
    expect(container.textContent).not.toContain('Mieux dormir');
    fireEvent.input(input, { target: { value: 'zzzz' } });
    await waitFor(() => expect(container.textContent).toContain('Aucun article ne correspond'));
  });
  test('après une perte, les contenus bébé et grossesse disparaissent', async () => {
    setState({ masquerBebe: true });
    window.history.pushState({}, '', '/tabs/explorer');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('Comprendre son cycle'));
    expect(container.textContent).not.toContain('Le suivi de grossesse');
  });
  test('ouvrir un article affiche son vrai texte', async () => {
    window.history.pushState({}, '', '/tabs/explorer');
    const { container } = render(<App />);
    const input = await waitFor(() => { const i = container.querySelector<HTMLInputElement>('input[type=search]'); expect(i).toBeTruthy(); return i!; });
    fireEvent.input(input, { target: { value: 'hygiène' } });
    await waitFor(() => expect(container.textContent).toContain('Hygiène intime au quotidien'));
    fireEvent.click(find(container, 'a', /Hygiène intime/));
    await waitFor(() => expect([...container.querySelectorAll('h1')].map((h) => h.textContent)).toContain('Hygiène intime au quotidien'));
    expect(container.textContent).toContain('produits parfumés');
  });
  test('nutrition : les onglets changent les listes', async () => {
    window.history.pushState({}, '', '/tabs/explorer/nutrition');
    const { container } = render(<App />);
    const tab = await waitFor(() => { const t = find(container, 'button', /^Calcium/); expect(t).toBeTruthy(); return t; });
    fireEvent.click(tab);
    expect(container.textContent).toContain('Lait et yaourt');
    expect(container.textContent).not.toContain('Ndolé');
  });
});

describe('Moi', () => {
  test('compteurs réels ; « Bonjour » seul sans prénom, avec le prénom du compte sinon', async () => {
    setState({ contacts: [{ id: 1, nom: 'A', tel: '+237612345678' }, { id: 2, nom: 'B', tel: '+237612345679' }], rappels: { 'rappel:Boire de l’eau': true } });
    window.history.pushState({}, '', '/tabs/moi');
    const { container } = render(<App />);
    await waitFor(() => expect(container.textContent).toContain('2 personnes de confiance'));
    expect(container.textContent).toContain('1 rappel actif');
    expect(container.querySelector('h1')!.textContent).toBe('Bonjour');
    expect(container.textContent).not.toContain('Amina');
    expect(container.textContent).not.toMatch(/mon prénom/);
    setState({ prenom: 'Awa' });
    await waitFor(() => expect(container.querySelector('h1')!.textContent).toBe('Bonjour, Awa'));
  });
});

describe('affichage', () => {
  test('la tuile principale garde son affichage après une recherche vide puis effacée', async () => {
    window.history.pushState({}, '', '/tabs/explorer');
    const { container } = render(<App />);
    const input = await waitFor(() => { const i = container.querySelector<HTMLInputElement>('input[type=search]'); expect(i).toBeTruthy(); return i!; });
    const feat = () => [...container.querySelectorAll<HTMLElement>('a')].find((a) => a.querySelector('img') && a.querySelectorAll(':scope > span').length >= 2)!;
    fireEvent.input(input, { target: { value: 'zzzz' } });
    await waitFor(() => expect(feat().style.display).toBe('none'));
    fireEvent.input(input, { target: { value: '' } });
    await waitFor(() => expect(feat().style.display).toBe('flex'));
  });
});
