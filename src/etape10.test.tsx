import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const bio = vi.hoisted(() => ({ dispo: true, ok: true, appels: 0 }));
const ico = vi.hoisted(() => ({ ok: true, dernier: null as boolean | null }));
vi.mock('./data/biometrie', () => ({
  empreinteDisponible: async () => bio.dispo,
  demanderEmpreinte: async () => { bio.appels++; return bio.ok; },
}));
vi.mock('./data/icone', () => ({ changerIcone: async (d: boolean) => { ico.dernier = d; return ico.ok; } }));

import App from './App';
import { getState, setState } from './data/store';

beforeEach(() => { bio.dispo = true; bio.ok = true; bio.appels = 0; ico.ok = true; ico.dernier = null; setState({ empreinte: false, iconeDiscrete: false, code: false }); });
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const reglage = async (re: RegExp) => {
  window.history.pushState({}, '', '/tabs/moi/confidentialite');
  const { container } = render(<App />);
  return waitFor(() => { const i = find(container, 'label', re)?.querySelector('input'); expect(i).toBeTruthy(); return i!; });
};

describe('empreinte digitale', () => {
  test('refusée tant que le code n’est pas activé', async () => {
    const cb = await reglage(/^Empreinte digitale/);
    fireEvent.click(cb);
    await waitFor(() => expect(cb.checked).toBe(false));
    expect(getState().empreinte).toBe(false);
  });
  test('activée après une empreinte reconnue', async () => {
    setState({ code: true });
    const cb = await reglage(/^Empreinte digitale/);
    fireEvent.click(cb);
    await waitFor(() => expect(getState().empreinte).toBe(true));
    expect(bio.appels).toBe(1);
  });
  test('pas activée si l’empreinte n’est pas reconnue ou absente', async () => {
    setState({ code: true }); bio.ok = false;
    const cb = await reglage(/^Empreinte digitale/);
    fireEvent.click(cb);
    await waitFor(() => expect(bio.appels).toBe(1));
    expect(getState().empreinte).toBe(false);
    bio.dispo = false; bio.appels = 0;
    fireEvent.click(cb); fireEvent.click(cb);
    expect(getState().empreinte).toBe(false);
  });
  test('à l’ouverture : proposée, et l’écran s’ouvre si elle est reconnue', async () => {
    setState({ code: true, empreinte: true });
    window.history.pushState({}, '', '/code');
    const { container } = render(<App />);
    await waitFor(() => expect(bio.appels).toBeGreaterThan(0));
    expect(find(container, 'a', /^Utiliser mon empreinte/)).toBeTruthy();
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/accueil'));
  });
  test('à l’ouverture : empreinte refusée, le code reste demandé', async () => {
    setState({ code: true, empreinte: true }); bio.ok = false;
    window.history.pushState({}, '', '/code');
    render(<App />);
    await waitFor(() => expect(bio.appels).toBeGreaterThan(0));
    expect(window.location.pathname).toBe('/code');
  });
});

describe('icône discrète', () => {
  test('l’interrupteur demande le changement au téléphone', async () => {
    const cb = await reglage(/^Icône discrète/);
    fireEvent.click(cb);
    await waitFor(() => expect(getState().iconeDiscrete).toBe(true));
    expect(ico.dernier).toBe(true);
    fireEvent.click(cb);
    await waitFor(() => expect(getState().iconeDiscrete).toBe(false));
    expect(ico.dernier).toBe(false);
  });
  test('hors téléphone : le changement échoue et l’interrupteur reste éteint', async () => {
    ico.ok = false;
    const cb = await reglage(/^Icône discrète/);
    fireEvent.click(cb);
    await waitFor(() => expect(ico.dernier).toBe(true));
    expect(getState().iconeDiscrete).toBe(false);
  });
});
