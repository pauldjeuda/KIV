import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const r = vi.hoisted(() => ({ ecouteur: null as null | ((c: boolean) => void), enLigne: true, maj: null as null | typeof MAJ, ouverts: [] as string[] }));
const MAJ = { versionCode: 99, version: '0.1.99', apkUrl: 'https://github.com/pauldjeuda/KIV/releases/download/v0.1.99/Kiva-v0.1.99.apk', sha256: 'a'.repeat(64), shaUrl: null, taille: 6291456 };
vi.mock('./data/reseau', () => ({ enLigne: async () => r.enLigne, surChangement: (f: (c: boolean) => void) => { r.ecouteur = f; return () => { r.ecouteur = null; }; } }));
vi.mock('./data/miseajour', () => ({ miseAJourDisponible: async () => r.maj, ouvrirLien: async (u: string) => { r.ouverts.push(u); } }));

vi.mock('./data/installation', () => ({ installationPossible: () => false, autorise: async () => true, ouvrirReglagesInstallation: async () => {}, telechargerEtInstaller: async () => ({ ok: true }), nettoyer: async () => {} }));
import App from './App';
import { etat } from './data/etat';
import { setState } from './data/store';

beforeEach(() => { r.enLigne = true; r.maj = null; r.ouverts = []; etat.maj = null; etat.majRefusee = false; etat.horsLigneMontre = false; });
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const vu = (c: ParentNode, sel: string, re: RegExp) => waitFor(() => { const e = find(c, sel, re); expect(e).toBeTruthy(); return e; });
const ouvrir = (path: string) => { window.history.pushState({}, '', path); return render(<App />); };

describe('hors connexion', () => {
  test('perte du réseau : l’écran s’ouvre une seule fois', async () => {
    ouvrir('/tabs/moi');
    await waitFor(() => expect(r.ecouteur).toBeTruthy());
    r.ecouteur!(false);
    await waitFor(() => expect(window.location.pathname).toBe('/etat/hors-ligne'));
    window.history.pushState({}, '', '/tabs/moi');
    r.ecouteur!(false);
    expect(window.location.pathname).toBe('/tabs/moi');
  });
  test('pas d’écran pendant le code ni l’introduction', async () => {
    setState({ code: true });
    ouvrir('/code');
    await waitFor(() => expect(r.ecouteur).toBeTruthy());
    r.ecouteur!(false);
    expect(window.location.pathname).toBe('/code');
    setState({ code: false });
  });
  test('« Réessayer » : toujours hors connexion = on reste, réseau revenu = on repart', async () => {
    r.enLigne = false;
    const { container } = ouvrir('/etat/hors-ligne');
    fireEvent.click(await vu(container, 'a', /Réessayer/));
    await waitFor(() => expect(document.body.textContent).toContain('Toujours hors connexion'));
    expect(window.location.pathname).toBe('/etat/hors-ligne');
    r.enLigne = true;
    fireEvent.click(find(container, 'a', /Réessayer/));
    await waitFor(() => expect(document.body.textContent).toContain('Connexion rétablie'));
  });
});

describe('mise à jour', () => {
  test('proposée quand une version plus récente existe, « Mettre à jour » ouvre le lien', async () => {
    r.maj = MAJ;
    const { container } = ouvrir('/tabs/accueil');
    await waitFor(() => expect(window.location.pathname).toBe('/etat/mise-a-jour'), { timeout: 8000 });
    fireEvent.click(await vu(container, 'a', /^Mettre à jour/));
    await waitFor(() => expect(r.ouverts).toEqual([MAJ.apkUrl]));
  }, 12000);
  test('« Plus tard » : plus reproposée pendant cette ouverture', async () => {
    etat.maj = MAJ;
    const { container } = ouvrir('/etat/mise-a-jour');
    fireEvent.click(await vu(container, 'a', /^Plus tard/));
    expect(etat.majRefusee).toBe(true);
  });
  test('aucune mise à jour : rien ne s’ouvre', async () => {
    ouvrir('/tabs/accueil');
    await new Promise((x) => setTimeout(x, 4600));
    expect(window.location.pathname).toBe('/tabs/accueil');
  }, 10000);
});
