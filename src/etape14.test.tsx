import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const m = vi.hoisted(() => ({ autorise: true, appels: [] as string[], issue: { ok: true } as { ok: boolean; etape?: string; message?: string }, progres: [] as number[] }));
vi.mock('./data/reseau', () => ({ enLigne: async () => true, surChangement: () => () => {} }));
vi.mock('./data/miseajour', () => ({ miseAJourDisponible: async () => null, ouvrirLien: async () => {} }));
vi.mock('./data/installation', () => ({
  installationPossible: () => true, autorise: async () => m.autorise, nettoyer: async () => {},
  ouvrirReglagesInstallation: async () => { m.appels.push('reglages'); },
  telechargerEtInstaller: async (_i: unknown, p: (n: number) => void) => { m.appels.push('telecharger'); p(42); m.progres.push(42); await new Promise((x) => setTimeout(x, 30)); return m.issue; },
}));
import App from './App';
import { etat } from './data/etat';

const INFO = { versionCode: 99, version: '0.1.99', apkUrl: 'https://github.com/pauldjeuda/KIV/releases/download/v0.1.99/Kiva-v0.1.99.apk', sha256: 'a'.repeat(64), shaUrl: null, taille: 6291456 };
beforeEach(() => { m.autorise = true; m.appels = []; m.issue = { ok: true }; m.progres = []; etat.maj = INFO; etat.majRefusee = false; });
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const vu = (c: ParentNode, sel: string, re: RegExp) => waitFor(() => { const e = find(c, sel, re); expect(e).toBeTruthy(); return e; });
const ouvrir = () => { window.history.pushState({}, '', '/etat/mise-a-jour'); return render(<App />); };

describe('mise à jour dans l’application', () => {
  test('affiche la version et la taille', async () => {
    const { container } = ouvrir();
    await vu(container, 'p', /^Version 0\.1\.99 · 6,0 Mo$/);
  });
  test('sans autorisation Android : explication, réglages ouverts, aucun téléchargement', async () => {
    m.autorise = false;
    const { container } = ouvrir();
    fireEvent.click(await vu(container, 'a', /^Mettre à jour/));
    fireEvent.click(await vu(document.body, '[role=dialog] button', /^Ouvrir les réglages$/));
    await waitFor(() => expect(m.appels).toEqual(['reglages']));
  });
  test('autorisation refusée dans la boîte : rien ne se passe', async () => {
    m.autorise = false;
    const { container } = ouvrir();
    fireEvent.click(await vu(container, 'a', /^Mettre à jour/));
    fireEvent.click(await vu(document.body, '[role=dialog] button', /^Annuler$/));
    expect(m.appels).toEqual([]);
  });
  test('autorisée : téléchargement avec progression, puis bouton remis', async () => {
    const { container } = ouvrir();
    const bouton = await vu(container, 'a', /^Mettre à jour/);
    fireEvent.click(bouton);
    await waitFor(() => expect(bouton.textContent).toContain('Téléchargement… 42 %'));
    await waitFor(() => expect(bouton.textContent).toContain('Mettre à jour'));
    expect(m.appels).toEqual(['telecharger']);
  });
  test('un double appui ne lance qu’un téléchargement', async () => {
    const { container } = ouvrir();
    const bouton = await vu(container, 'a', /^Mettre à jour/);
    fireEvent.click(bouton); fireEvent.click(bouton);
    await waitFor(() => expect(bouton.textContent).toContain('Mettre à jour'));
    expect(m.appels).toEqual(['telecharger']);
  });
  test('échec : message clair et possibilité de réessayer', async () => {
    m.issue = { ok: false, etape: 'verification', message: 'Le fichier reçu est incomplet ou ne correspond pas : il n’a pas été installé.' };
    const { container } = ouvrir();
    fireEvent.click(await vu(container, 'a', /^Mettre à jour/));
    await waitFor(() => expect(document.body.textContent).toContain('n’a pas été installé'));
    fireEvent.click(await vu(container, 'a', /^Mettre à jour/));
    await waitFor(() => expect(m.appels).toEqual(['telecharger', 'telecharger']));
  });
  test('« Plus tard » pendant le téléchargement : refusé ; sinon, ne redemande plus', async () => {
    const { container } = ouvrir();
    fireEvent.click(await vu(container, 'a', /^Mettre à jour/));
    await vu(container, 'a', /^Téléchargement/);
    fireEvent.click(find(container, 'a', /^Plus tard/));
    expect(etat.majRefusee).toBe(false);
    await vu(container, 'a', /^Mettre à jour/);
    fireEvent.click(find(container, 'a', /^Plus tard/));
    expect(etat.majRefusee).toBe(true);
  });
});
