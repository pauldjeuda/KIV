import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const a = vi.hoisted(() => ({
  google: null as unknown, deco: { ok: true, valeur: undefined } as unknown, email: null as unknown, creer: null as unknown, reset: null as unknown, suppr: null as unknown, appels: [] as string[],
}));
const COMPTE = { uid: 'u1', email: 'a@b.cm', nom: 'Awa Mbarga', google: true };
vi.mock('./data/auth', () => ({
  connecterGoogle: async () => { a.appels.push('google'); return a.google; },
  connecterEmail: async (e: string, m: string) => { a.appels.push(`email:${e}:${m}`); return a.email; },
  creerCompteEmail: async (e: string, m: string) => { a.appels.push(`creer:${e}:${m}`); return a.creer; },
  envoyerReinitialisation: async (e: string) => { a.appels.push(`reset:${e}`); return a.reset; },
  supprimerCompteEnLigne: async () => { a.appels.push('suppr'); return a.suppr; },
  deconnecter: async () => { a.appels.push('deco'); return a.deco; },
  compteActuel: async () => ({ ok: true, valeur: null }),
}));

import App from './App';
import { getState, setState } from './data/store';

const OK = (v: unknown) => ({ ok: true, valeur: v });
beforeEach(() => {
  a.appels = []; a.deco = OK(undefined); a.google = OK(COMPTE); a.email = OK({ ...COMPTE, google: false, nom: '' }); a.creer = OK({ ...COMPTE, google: false, nom: '' });
  a.reset = OK(undefined); a.suppr = OK(undefined); setState({ compte: null, prenom: '', onboarded: false });
});
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const vu = (c: ParentNode, sel: string, re: RegExp) => waitFor(() => { const e = find(c, sel, re); expect(e).toBeTruthy(); return e; });
const ouvrir = async (path: string) => { window.history.pushState({}, '', path); return render(<App />); };
const taper = (el: Element, v: string) => fireEvent.change(el, { target: { value: v } });

describe('continuer sans compte', () => {
  test('un ancien compte est oublié et déconnecté, pas affiché', async () => {
    setState({ compte: COMPTE, prenom: 'Awa', sauvegarde: true });
    const { container } = await ouvrir('/compte');
    fireEvent.click(await vu(container, 'a', /^Continuer sans compte/));
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/accueil'));
    expect(getState().compte).toBeNull(); expect(getState().sauvegarde).toBe(false); expect(getState().prenom).toBe('');
    expect(a.appels).toContain('deco');
  });
  test('un prénom choisi à la main est gardé', async () => {
    setState({ compte: COMPTE, prenom: 'Mimi' });
    const { container } = await ouvrir('/compte');
    fireEvent.click(await vu(container, 'a', /^Continuer sans compte/));
    await waitFor(() => expect(getState().compte).toBeNull());
    expect(getState().prenom).toBe('Mimi');
  });
});

describe('compte : Google', () => {
  test('connexion réussie : compte gardé, prénom repris de Google, accueil', async () => {
    const { container } = await ouvrir('/compte');
    fireEvent.click(await waitFor(() => { const g = find(container, 'a', /Google$/); expect(g).toBeTruthy(); return g; }));
    await waitFor(() => expect(getState().compte?.email).toBe('a@b.cm'));
    expect(getState().prenom).toBe('Awa');
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/accueil'));
  });
  test('un prénom déjà choisi n’est pas remplacé', async () => {
    setState({ prenom: 'Belle' });
    const { container } = await ouvrir('/compte');
    fireEvent.click(await vu(container, 'a', /Google$/));
    await waitFor(() => expect(getState().compte).not.toBeNull());
    expect(getState().prenom).toBe('Belle');
  });
  test('échec réseau : on reste sur place, rien n’est gardé', async () => {
    a.google = { ok: false, message: 'Pas de réseau pour le moment.', annule: false };
    const { container } = await ouvrir('/compte');
    fireEvent.click(await vu(container, 'a', /Google$/));
    await waitFor(() => expect(a.appels).toContain('google'));
    expect(getState().compte).toBeNull();
    expect(window.location.pathname).toBe('/compte');
  });
  test('« Continuer sans compte » marche sans rien appeler', async () => {
    const { container } = await ouvrir('/compte');
    fireEvent.click(await vu(container, 'a', /^Continuer sans compte/));
    await waitFor(() => expect(window.location.pathname).toBe('/tabs/accueil'));
    expect(a.appels).toEqual([]);
    expect(getState().compte).toBeNull();
  });
});

describe('compte : e-mail', () => {
  test('le bouton Mot de passe ouvre la connexion', async () => {
    const { container } = await ouvrir('/compte');
    fireEvent.click(await vu(container, 'a', /^Mot de passe$/));
    await waitFor(() => expect(window.location.pathname).toBe('/connexion'));
  });
  test('connexion : champs vérifiés avant tout appel', async () => {
    const { container } = await ouvrir('/connexion');
    const go = await vu(container, 'a', /^Se connecter/);
    fireEvent.click(go);
    expect(a.appels).toEqual([]);
    const [e, m] = [...container.querySelectorAll('input')];
    taper(e, 'pas-un-email'); taper(m, 'x'); fireEvent.click(go);
    expect(a.appels).toEqual([]);
  });
  test('connexion réussie', async () => {
    const { container } = await ouvrir('/connexion');
    const [e, m] = await waitFor(() => { const i = [...container.querySelectorAll('input')]; expect(i.length).toBe(2); return i; });
    taper(e, 'a@b.cm'); taper(m, 'secret123');
    fireEvent.click(find(container, 'a', /^Se connecter/));
    await waitFor(() => expect(a.appels).toContain('email:a@b.cm:secret123'));
    await waitFor(() => expect(getState().compte?.email).toBe('a@b.cm'));
  });
  test('mauvais mot de passe : message, pas de compte', async () => {
    a.email = { ok: false, message: 'E-mail ou mot de passe incorrect', annule: false };
    const { container } = await ouvrir('/connexion');
    const [e, m] = await waitFor(() => { const i = [...container.querySelectorAll('input')]; expect(i.length).toBe(2); return i; });
    taper(e, 'a@b.cm'); taper(m, 'mauvais123');
    fireEvent.click(find(container, 'a', /^Se connecter/));
    await waitFor(() => expect(document.body.textContent).toContain('incorrect'));
    expect(getState().compte).toBeNull();
  });
  test('« Créer un compte » ouvre le nouveau formulaire', async () => {
    const { container } = await ouvrir('/connexion');
    fireEvent.click(await vu(container, 'a', /^Créer un compte/));
    await waitFor(() => expect(window.location.pathname).toBe('/creer-compte'));
  });
  test('création : les deux mots de passe doivent être identiques et assez longs', async () => {
    const { container } = await ouvrir('/creer-compte');
    const ins = await waitFor(() => { const i = [...container.querySelectorAll('input')]; expect(i.length).toBe(3); return i; });
    const go = find(container, 'a', /^Créer mon compte/);
    taper(ins[0], 'a@b.cm'); taper(ins[1], 'court'); taper(ins[2], 'court'); fireEvent.click(go);
    taper(ins[1], 'longmotdepasse'); taper(ins[2], 'autrechose123'); fireEvent.click(go);
    expect(a.appels).toEqual([]);
    taper(ins[2], 'longmotdepasse'); fireEvent.click(go);
    await waitFor(() => expect(a.appels).toContain('creer:a@b.cm:longmotdepasse'));
    await waitFor(() => expect(getState().compte).not.toBeNull());
  });
  test('récupération : e-mail seulement, même réponse dans tous les cas', async () => {
    const { container } = await ouvrir('/recuperation');
    const inp = await waitFor(() => { const i = container.querySelector('input'); expect(i).toBeTruthy(); return i!; });
    expect(inp.type).toBe('email');
    const go = find(container, 'a', /^Recevoir le message/);
    taper(inp, '6 12 34 56 78'); fireEvent.click(go);
    expect(a.appels).toEqual([]);
    taper(inp, 'a@b.cm'); fireEvent.click(go);
    await waitFor(() => expect(a.appels).toContain('reset:a@b.cm'));
  });
});

describe('suppression du compte', () => {
  test('sans compte : efface les données locales, sans appel réseau', async () => {
    const { container } = await ouvrir('/tabs/moi/supprimer');
    fireEvent.click(await vu(container, 'a', /^Supprimer définitivement/));
    await waitFor(() => expect(window.location.pathname).toBe('/splash'));
    expect(a.appels).toEqual([]);
  });
  test('avec compte Google : le compte est supprimé en ligne avant l’effacement local', async () => {
    setState({ compte: COMPTE });
    const { container } = await ouvrir('/tabs/moi/supprimer');
    fireEvent.click(await vu(container, 'a', /^Supprimer définitivement/));
    await waitFor(() => expect(a.appels).toContain('suppr'));
    await waitFor(() => expect(getState().compte).toBeNull());
  });
  test('compte non supprimé (réseau) : rien n’est effacé', async () => {
    setState({ compte: COMPTE, prenom: 'Awa' }); a.suppr = { ok: false, message: 'Pas de réseau', annule: false };
    const { container } = await ouvrir('/tabs/moi/supprimer');
    fireEvent.click(await vu(container, 'a', /^Supprimer définitivement/));
    await waitFor(() => expect(a.appels).toContain('suppr'));
    expect(getState().compte).not.toBeNull(); expect(getState().prenom).toBe('Awa');
    expect(window.location.pathname).toBe('/tabs/moi/supprimer');
  });
});

describe('après la connexion : page Moi', () => {
  const carte = async (c: ParentNode) => (await waitFor(() => { const e = c.querySelector<HTMLElement>('div[data-nv]'); expect(e).toBeTruthy(); return e!; }));
  test('plus de bouton « prénom » ni de ligne « Démo » dans Moi', async () => {
    const { container } = await ouvrir('/tabs/moi');
    await carte(container);
    expect(container.textContent).not.toMatch(/mon prénom/);
    expect(container.textContent).not.toMatch(/Démo/);
  });
  test('sans compte : pas de carte, et une ligne « Se connecter » (jamais cachée) qui ouvre l’écran Compte', async () => {
    const { container } = await ouvrir('/tabs/moi');
    expect((await carte(container)).style.display).toBe('none');
    const l = await vu(container, 'a', /^Se connecter/);
    expect(l.style.display).not.toBe('none');
    fireEvent.click(l);
    await waitFor(() => expect(window.location.pathname).toBe('/compte'));
  });
  test('avec compte : nom, e-mail, fournisseur, photo, et ligne « Se déconnecter »', async () => {
    setState({ compte: { ...COMPTE, photo: 'https://exemple.test/p.jpg' } });
    const { container } = await ouvrir('/tabs/moi');
    const c = await carte(container);
    expect(c.style.display).toBe('flex');
    expect(c.textContent).toContain('Awa Mbarga'); expect(c.textContent).toContain('a@b.cm'); expect(c.textContent).toContain('Connectée avec Google');
    expect(c.querySelector('img')?.getAttribute('src')).toBe('https://exemple.test/p.jpg');
    expect(c.querySelector('button')).toBeNull();
    expect((await vu(container, 'a', /^Se déconnecter/)).style.display).not.toBe('none');
  });
  test('sans photo : l’initiale du nom', async () => {
    setState({ compte: { ...COMPTE, google: false } });
    const { container } = await ouvrir('/tabs/moi');
    const c = await carte(container);
    expect(c.querySelector('img')).toBeNull(); expect(c.textContent).toContain('A'); expect(c.textContent).toContain('Connectée par e-mail');
  });
  test('la fenêtre de déconnexion est hors de l’application (le « + » ne passe pas dessus)', async () => {
    setState({ compte: COMPTE });
    const { container } = await ouvrir('/tabs/moi');
    fireEvent.click(await vu(container, 'a', /^Se déconnecter/));
    const d = await vu(document.body, '[role=dialog]', /Vous déconnecter/);
    expect(d.parentElement).toBe(document.body);
  });
  test('déconnexion : confirmée, compte oublié, retour à l’écran Compte, données gardées', async () => {
    setState({ compte: COMPTE, prenom: 'Awa', sauvegarde: true });
    const { container } = await ouvrir('/tabs/moi');
    fireEvent.click(await vu(container, 'a', /^Se déconnecter/));
    fireEvent.click(await vu(document.body, '[role=dialog] button', /^Me déconnecter$/));
    await waitFor(() => expect(getState().compte).toBeNull());
    expect(a.appels).toContain('deco'); expect(getState().prenom).toBe('Awa'); expect(getState().sauvegarde).toBe(false);
    await waitFor(() => expect(window.location.pathname).toBe('/compte'));
  });
  test('déconnexion annulée : rien ne change', async () => {
    setState({ compte: COMPTE });
    const { container } = await ouvrir('/tabs/moi');
    fireEvent.click(await vu(container, 'a', /^Se déconnecter/));
    fireEvent.click(await vu(document.body, '[role=dialog] button', /^Annuler$/));
    expect(getState().compte).not.toBeNull(); expect(a.appels).not.toContain('deco');
  });
  test('déconnexion en ligne en erreur : sur le téléphone la personne est quand même déconnectée', async () => {
    setState({ compte: COMPTE }); a.deco = { ok: false, message: 'Pas de réseau pour le moment.', annule: false };
    const { container } = await ouvrir('/tabs/moi');
    fireEvent.click(await vu(container, 'a', /^Se déconnecter/));
    fireEvent.click(await vu(document.body, '[role=dialog] button', /^Me déconnecter$/));
    await waitFor(() => expect(getState().compte).toBeNull());
    await waitFor(() => expect(window.location.pathname).toBe('/compte'));
  });
});
