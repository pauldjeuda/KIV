import { beforeEach, describe, expect, test, vi } from 'vitest';

const p = vi.hoisted(() => ({ appels: [] as string[], google: [] as Array<() => Promise<unknown>>, email: null as null | (() => Promise<unknown>) }));
vi.mock('@capacitor/core', async (orig) => ({ ...(await orig<typeof import('@capacitor/core')>()), Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } }));
/** Comme un vrai plugin Capacitor : répond à N'IMPORTE QUEL nom, y compris `then` (qui, pris pour une promesse, ne répond jamais). */
vi.mock('@capacitor-firebase/authentication', () => {
  const impl: Record<string, unknown> = {
    signInWithGoogle: async (o?: { useCredentialManager?: boolean }) => { p.appels.push(`google:${o?.useCredentialManager === false ? 'ancien' : 'moderne'}`); return p.google.shift()!(); },
    signInWithEmailAndPassword: async () => p.email!(),
    createUserWithEmailAndPassword: async () => p.email!(),
  };
  const FirebaseAuthentication = new Proxy({}, { get: (_, prop: string) => (prop === 'then' ? () => new Promise(() => {}) : impl[prop] ?? (async () => undefined)) });
  return { FirebaseAuthentication };
});
import { connecterEmail, connecterGoogle, creerCompteEmail } from './auth';

const USER = { user: { uid: 'u1', email: 'a@b.cm', displayName: 'Awa Mbarga', photoUrl: 'https://p.test/a.jpg', providerData: [{ providerId: 'google.com' }] } };
beforeEach(() => { p.appels = []; p.google = []; p.email = null; });

describe('connexion (plugin simulé)', () => {
  test('Google : compte, nom et photo récupérés', async () => {
    p.google = [async () => USER];
    const r = await connecterGoogle();
    expect(r).toEqual({ ok: true, valeur: { uid: 'u1', email: 'a@b.cm', nom: 'Awa Mbarga', google: true, photo: 'https://p.test/a.jpg' } });
    expect(p.appels).toEqual(['google:moderne']);
  });
  test('Google : si le sélecteur moderne échoue, repli sur l’ancien', async () => {
    p.google = [async () => { throw Object.assign(new Error('No credentials available'), { code: 'x' }); }, async () => USER];
    const r = await connecterGoogle();
    expect(r.ok).toBe(true); expect(p.appels).toEqual(['google:moderne', 'google:ancien']);
  });
  test('Google : annulation = pas de repli, pas de message', async () => {
    p.google = [async () => { throw Object.assign(new Error('The user canceled the sign-in flow.'), { code: 'SIGN_IN_CANCELED' }); }];
    const r = await connecterGoogle();
    expect(r).toMatchObject({ ok: false, annule: true }); expect(p.appels).toEqual(['google:moderne']);
  });
  test('Google : sans réseau = pas de repli, message réseau', async () => {
    p.google = [async () => { throw Object.assign(new Error('x'), { code: 'auth/network-request-failed' }); }];
    const r = await connecterGoogle();
    expect(!r.ok && r.message).toMatch(/Pas de réseau/); expect(p.appels).toHaveLength(1);
  });
  test('e-mail non activé côté serveur : message explicite', async () => {
    p.email = async () => { throw Object.assign(new Error('This operation is not allowed.'), { code: 'auth/operation-not-allowed' }); };
    const r = await creerCompteEmail('a@b.cm', 'motdepasse1');
    expect(!r.ok && r.message).toMatch(/pas encore activé/);
  });
  test('e-mail : mauvais identifiants', async () => {
    p.email = async () => { throw Object.assign(new Error('x'), { code: 'auth/invalid-credential' }); };
    const r = await connecterEmail('a@b.cm', 'mauvais');
    expect(!r.ok && r.message).toMatch(/incorrect/);
  });
  test('une demande sans réponse ne bloque jamais : délai puis message', async () => {
    vi.useFakeTimers();
    p.email = () => new Promise(() => {});
    const attente = connecterEmail('a@b.cm', 'motdepasse1');
    await vi.advanceTimersByTimeAsync(31_000);
    const r = await attente; vi.useRealTimers();
    expect(!r.ok && r.message).toMatch(/Pas de réponse.*étape : réponse de Firebase/);
  });
});
