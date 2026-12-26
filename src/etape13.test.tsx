import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const s = vi.hoisted(() => ({ appels: [] as string[], lecture: null as unknown, sauve: null as unknown, suppr: null as unknown }));
vi.mock('./data/sauvegarde', () => ({
  sauvegarder: async (m: string) => { s.appels.push(`sauve:${m}`); return s.sauve; },
  lire: async (m: string) => { s.appels.push(`lire:${m}`); return s.lecture; },
  supprimerCopie: async () => { s.appels.push('suppr'); return s.suppr; },
}));
vi.mock('./data/auth', () => ({
  connecterGoogle: async () => ({ ok: false, message: '', annule: true }), connecterEmail: async () => ({ ok: false, message: '', annule: true }),
  creerCompteEmail: async () => ({ ok: false, message: '', annule: true }), envoyerReinitialisation: async () => ({ ok: true, valeur: undefined }),
  supprimerCompteEnLigne: async (_g: boolean, _e: string, _m: string, _uid: string, avant?: (u: string) => Promise<string>) => { const raison = avant ? await avant('u1') : ''; s.appels.push(`avant:${avant ? !raison : 'non'}`); return raison ? { ok: false, message: raison, annule: false } : { ok: true, valeur: undefined }; },
  deconnecter: async () => ({ ok: true, valeur: undefined }), compteActuel: async () => ({ ok: true, valeur: null }),
}));

import App from './App';
import { addEntries, getState, setState } from './data/store';

const OK = (v: unknown) => ({ ok: true, valeur: v });
const COMPTE = { uid: 'u1', email: 'a@b.cm', nom: 'Awa', google: true };
beforeEach(() => { s.appels = []; s.sauve = OK('2026-06-01T10:00:00.000Z'); s.suppr = OK(undefined); s.lecture = OK({ aucune: true }); setState({ compte: COMPTE, sauvegarde: false, sauvegardeLe: null, entries: [], prenom: '' }); });
afterEach(() => cleanup());
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;
const vu = (c: ParentNode, sel: string, re: RegExp) => waitFor(() => { const e = find(c, sel, re); expect(e).toBeTruthy(); return e; });
const ouvrir = async () => { window.history.pushState({}, '', '/tabs/moi/confidentialite'); return render(<App />); };
const bouton = async (re: RegExp) => fireEvent.click(await vu(document.body, '[role=dialog] button', re));
const mdp = async (v: string, ok: RegExp) => { const i = await waitFor(() => { const e = document.querySelector<HTMLInputElement>('[role=dialog] input[type=password]'); expect(e).toBeTruthy(); return e!; }); fireEvent.change(i, { target: { value: v } }); await bouton(ok); };
const interrupteur = async (c: ParentNode) => (await vu(c, 'label', /^Sauvegarde chiffrée/)).querySelector('input')!;

describe('sauvegarde chiffrée : activation', () => {
  test('désactivée par défaut', async () => { const { container } = await ouvrir(); expect((await interrupteur(container)).checked).toBe(false); });
  test('sans compte : refusée', async () => {
    setState({ compte: null });
    const { container } = await ouvrir(); fireEvent.click(await interrupteur(container));
    await waitFor(() => expect(document.body.textContent).toContain('Connectez-vous d’abord'));
    expect(getState().sauvegarde).toBe(false); expect(s.appels).toEqual([]);
  });
  test('consentement refusé : rien n’est envoyé', async () => {
    const { container } = await ouvrir(); fireEvent.click(await interrupteur(container));
    await vu(document.body, '[role=dialog]', /hors du Cameroun/);
    await bouton(/^Annuler$/);
    expect(getState().sauvegarde).toBe(false); expect(s.appels).toEqual([]);
  });
  test('consentement, mot de passe confirmé : sauvegarde faite et activée', async () => {
    const { container } = await ouvrir(); fireEvent.click(await interrupteur(container));
    await bouton(/^J’accepte$/);
    await mdp('motdepasse1', /^Continuer$/);
    await mdp('motdepasse1', /^Sauvegarder$/);
    await waitFor(() => expect(getState().sauvegarde).toBe(true));
    expect(s.appels).toEqual(['sauve:motdepasse1']);
    expect(getState().sauvegardeLe).toBe('2026-06-01T10:00:00.000Z');
  });
  test('mot de passe trop court ou différent : rien n’est envoyé', async () => {
    const { container } = await ouvrir(); fireEvent.click(await interrupteur(container));
    await bouton(/^J’accepte$/); await mdp('court', /^Continuer$/);
    await waitFor(() => expect(document.body.textContent).toContain('au moins 8 caractères'));
    expect(s.appels).toEqual([]);
  });
  test('échec de l’envoi : la sauvegarde reste désactivée', async () => {
    s.sauve = { ok: false, message: 'Pas de réseau pour le moment.', annule: false };
    const { container } = await ouvrir(); fireEvent.click(await interrupteur(container));
    await bouton(/^J’accepte$/); await mdp('motdepasse1', /^Continuer$/); await mdp('motdepasse1', /^Sauvegarder$/);
    await waitFor(() => expect(s.appels).toEqual(['sauve:motdepasse1']));
    expect(getState().sauvegarde).toBe(false);
  });
});

describe('sauvegarde chiffrée : usage', () => {
  test('« Sauvegarder maintenant » demande le mot de passe', async () => {
    setState({ sauvegarde: true });
    const { container } = await ouvrir(); fireEvent.click(await vu(container, 'a', /^Sauvegarder maintenant/));
    await mdp('motdepasse1', /^Sauvegarder$/);
    await waitFor(() => expect(s.appels).toEqual(['sauve:motdepasse1']));
  });
  test('« Sauvegarder maintenant » sans activation : message', async () => {
    const { container } = await ouvrir(); fireEvent.click(await vu(container, 'a', /^Sauvegarder maintenant/));
    await waitFor(() => expect(document.body.textContent).toContain('Activez d’abord'));
    expect(s.appels).toEqual([]);
  });
  test('restauration : remplace les données après confirmation', async () => {
    s.lecture = OK({ restauration: { entries: [{ id: 5, date: '2026-04-02', kind: 'note', label: 'Note', detail: 'ancien' }], reglages: { prenom: 'Awa', mode: 'grossesse', lmp: '2026-03-01' }, le: '2026-06-01T10:00:00.000Z' } });
    addEntries([{ date: '2026-01-01', kind: 'note', label: 'Note', detail: 'à remplacer' }]);
    const { container } = await ouvrir(); fireEvent.click(await vu(container, 'a', /^Restaurer ma sauvegarde/));
    await mdp('motdepasse1', /^Chercher$/);
    await vu(document.body, '[role=dialog]', /1 saisie/);
    await bouton(/^Restaurer$/);
    await waitFor(() => expect(getState().entries.map((e) => e.detail)).toEqual(['ancien']));
    expect(getState().prenom).toBe('Awa'); expect(getState().mode).toBe('grossesse');
  });
  test('restauration refusée : rien ne change', async () => {
    s.lecture = OK({ restauration: { entries: [], reglages: {}, le: '' } });
    addEntries([{ date: '2026-01-01', kind: 'note', label: 'Note', detail: 'garde' }]);
    const { container } = await ouvrir(); fireEvent.click(await vu(container, 'a', /^Restaurer ma sauvegarde/));
    await mdp('motdepasse1', /^Chercher$/); await bouton(/^Annuler$/);
    expect(getState().entries).toHaveLength(1);
  });
  test('mauvais mot de passe, ou aucune sauvegarde : message clair', async () => {
    s.lecture = OK({ mauvaisMotDePasse: true });
    const { container } = await ouvrir(); fireEvent.click(await vu(container, 'a', /^Restaurer ma sauvegarde/));
    await mdp('mauvais', /^Chercher$/);
    await waitFor(() => expect(document.body.textContent).toContain('Mot de passe incorrect'));
  });
  test('arrêt : « Supprimer la copie en ligne »', async () => {
    setState({ sauvegarde: true, sauvegardeLe: '2026-06-01T10:00:00.000Z' });
    const { container } = await ouvrir(); fireEvent.click(await interrupteur(container));
    await bouton(/^Supprimer la copie en ligne$/);
    await waitFor(() => expect(getState().sauvegarde).toBe(false));
    expect(s.appels).toEqual(['suppr']); expect(getState().sauvegardeLe).toBeNull();
  });
  test('arrêt : « Garder la copie » ne supprime rien', async () => {
    setState({ sauvegarde: true, sauvegardeLe: '2026-06-01T10:00:00.000Z' });
    const { container } = await ouvrir(); fireEvent.click(await interrupteur(container));
    await bouton(/^Garder la copie en ligne$/);
    await waitFor(() => expect(getState().sauvegarde).toBe(false));
    expect(s.appels).toEqual([]);
  });
  test('arrêt annulé : la sauvegarde reste active', async () => {
    setState({ sauvegarde: true });
    const { container } = await ouvrir(); const i = await interrupteur(container); fireEvent.click(i);
    await bouton(/^Annuler$/);
    expect(getState().sauvegarde).toBe(true);
  });
});

describe('suppression du compte', () => {
  test('la copie en ligne est effacée avant le compte', async () => {
    window.history.pushState({}, '', '/tabs/moi/supprimer');
    const { container } = render(<App />);
    fireEvent.click(await vu(container, 'a', /^Supprimer définitivement/));
    await waitFor(() => expect(s.appels).toEqual(['suppr', 'avant:true']) , { timeout: 3000 });
  });
});

describe('base en ligne muette', () => {
  const muette = { ok: false, message: 'Pas de réponse du service de connexion.', annule: false };
  const supprimer = async () => { window.history.pushState({}, '', '/tabs/moi/supprimer'); const { container } = render(<App />); fireEvent.click(await vu(container, 'a', /^Supprimer définitivement/)); };
  test('jamais de sauvegarde : Kiva demande, puis supprime le compte', async () => {
    s.suppr = muette; await supprimer(); await vu(document.body, '[role=dialog]', /Supprimer quand même/); expect(getState().compte).toBeTruthy();
    await bouton(/^Supprimer$/); await waitFor(() => expect(getState().compte).toBeNull()); expect(s.appels).toEqual(['suppr', 'avant:false', 'avant:non']);
  });
  test('avec une sauvegarde : rien n’est supprimé, la raison est affichée', async () => {
    s.suppr = muette; setState({ sauvegarde: true, sauvegardeLe: '2026-06-01T10:00:00.000Z' }); await supprimer();
    await waitFor(() => expect(document.body.textContent).toContain('Pas de réponse du service')); expect(getState().compte).toBeTruthy(); expect(s.appels).toEqual(['suppr', 'avant:false']);
  });
});
