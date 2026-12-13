import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const n = vi.hoisted(() => ({ jetons: [] as string[] }));
vi.mock('@capacitor-firebase/authentication', async (orig) => {
  const m = await orig<typeof import('@capacitor-firebase/authentication')>();
  return { ...m, FirebaseAuthentication: { signInWithCustomToken: async (o: { token: string }) => { n.jetons.push(o.token); return { user: { uid: 'm123' } }; } } };
});

import App from './App';
import { getState, setState } from './data/store';
import * as cm from './data/codeMail';

const appels: any[] = [];
let reponses: any[] = [];
beforeEach(() => {
  appels.length = 0; reponses = []; n.jetons.length = 0; cm.oublierEmail(); cm.config.url = 'https://exemple.test/s'; cm.config.natif = () => true;
  setState({ compte: null, prenom: '', onboarded: false });
  vi.stubGlobal('fetch', async (_u: string, o: any) => { appels.push(JSON.parse(o.body)); return { json: async () => reponses.shift() ?? { ok: true } }; });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const find = (c: ParentNode, sel: string, re: RegExp) => [...c.querySelectorAll<HTMLElement>(sel)].find((e) => re.test(e.textContent ?? ''))!;

describe('code par e-mail (service Google)', () => {
  test('service non configuré : message clair, rien n’est envoyé', async () => {
    cm.config.url = '';
    const r = await cm.demanderCode('a@b.cm');
    expect(!r.ok && r.message).toMatch(/pas encore activé/); expect(appels).toHaveLength(0);
  });
  test('demande puis bon code : connecté avec le jeton, adresse gardée', async () => {
    expect((await cm.demanderCode(' Awa@B.cm ')).ok).toBe(true);
    expect(appels[0]).toEqual({ action: 'envoyer', email: 'awa@b.cm' });
    reponses.push({ ok: true, token: 'JETON' });
    const r = await cm.verifierCode('123456');
    expect(appels[1]).toEqual({ action: 'verifier', email: 'awa@b.cm', code: '123456' });
    expect(r.ok && r.valeur).toMatchObject({ uid: 'm123', email: 'awa@b.cm', google: false }); expect(n.jetons).toEqual(['JETON']);
  });
  test('mauvais code, trop de demandes, réseau coupé : messages', async () => {
    await cm.demanderCode('a@b.cm');
    reponses.push({ ok: false, erreur: 'faux' }); expect((await cm.verifierCode('000000'))).toMatchObject({ ok: false, message: cm.MESSAGE_CODE_FAUX });
    reponses.push({ ok: false, erreur: 'attendre' }); expect((await cm.demanderCode('a@b.cm'))).toMatchObject({ ok: false, message: expect.stringMatching(/une minute/) });
    vi.stubGlobal('fetch', async () => { throw new Error('off'); });
    expect((await cm.demanderCode('a@b.cm'))).toMatchObject({ ok: false, message: expect.stringMatching(/Pas de réseau/) });
  });
  test('l’adresse masquée ne montre pas tout', () => { expect(cm.masquer('awa.mbarga@gmail.com')).toMatch(/^aw•+@gmail\.com$/); });
});

describe('écrans Compte et code', () => {
  test('adresse invalide refusée ; adresse correcte : code envoyé puis écran du code avec adresse masquée ; bon code : connectée', async () => {
    window.history.pushState({}, '', '/compte');
    const { container } = render(<App />);
    const input = await waitFor(() => { const i = container.querySelector<HTMLInputElement>('input[type=email]'); expect(i).toBeTruthy(); return i!; });
    const go = find(container, 'a', /^Recevoir le code/);
    fireEvent.change(input, { target: { value: 'pas-une-adresse' } }); fireEvent.click(go);
    await new Promise((r) => setTimeout(r, 50));
    expect(window.location.pathname).toBe('/compte'); expect(appels).toHaveLength(0);
    fireEvent.change(input, { target: { value: 'awa.mbarga@gmail.com' } }); fireEvent.click(go);
    await waitFor(() => expect(window.location.pathname).toBe('/code-sms'));
    expect(appels[0]).toMatchObject({ action: 'envoyer' });
    await waitFor(() => expect(document.body.textContent).toContain('aw•'));
    expect(document.querySelectorAll('[role=group] > span').length).toBe(6);
    const saisie = document.querySelector<HTMLInputElement>('input[inputmode=numeric]')!;
    fireEvent.change(saisie, { target: { value: '12345' } });
    fireEvent.click(find(document.body, 'a', /^Valider/));
    await new Promise((r) => setTimeout(r, 50));
    expect(appels).toHaveLength(1); // 5 chiffres : rien n'est vérifié
    reponses.push({ ok: true, token: 'J' });
    fireEvent.change(saisie, { target: { value: '123456' } });
    fireEvent.click(find(document.body, 'a', /^Valider/));
    await waitFor(() => expect(getState().compte?.uid).toBe('m123'));
    expect(getState().compte?.email).toBe('awa.mbarga@gmail.com');
  });
  test('mauvais code : message d’erreur sous les cases', async () => {
    await cm.demanderCode('a@b.cm');
    window.history.pushState({}, '', '/code-sms');
    render(<App />);
    const saisie = await waitFor(() => { const i = document.querySelector<HTMLInputElement>('input[inputmode=numeric]'); expect(i).toBeTruthy(); return i!; });
    reponses.push({ ok: false, erreur: 'faux' });
    fireEvent.change(saisie, { target: { value: '654321' } });
    fireEvent.click(find(document.body, 'a', /^Valider/));
    await waitFor(() => expect(document.body.textContent).toContain('Ce code ne correspond pas. Vérifiez l’e-mail.'));
    expect(getState().compte).toBeNull();
  });
});
