import { beforeEach, describe, expect, test, vi } from 'vitest';

const base = vi.hoisted(() => ({ docs: new Map<string, unknown>(), echec: null as null | Error }));
vi.mock('@capacitor/core', async (orig) => ({ ...(await orig<typeof import('@capacitor/core')>()), Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } }));
vi.mock('@capacitor-firebase/firestore', () => {
  const impl: Record<string, unknown> = {
    setDocument: async ({ reference, data }: { reference: string; data: unknown }) => { if (base.echec) throw base.echec; base.docs.set(reference, data); },
    getDocument: async ({ reference }: { reference: string }) => { if (base.echec) throw base.echec; return { snapshot: { data: base.docs.get(reference) ?? null } }; },
    deleteDocument: async ({ reference }: { reference: string }) => { if (base.echec) throw base.echec; base.docs.delete(reference); },
  };
  // comme un vrai plugin Capacitor : toute propriété, y compris `then`, est « une méthode »
  return { FirebaseFirestore: new Proxy({}, { get: (_, prop: string) => (prop === 'then' ? () => new Promise(() => {}) : impl[prop]) }) };
});
vi.mock('./db', async () => { const { memoryDb } = await import('./db/memory'); const d = memoryDb(); return { openDb: async () => d, forgetDb: () => {} }; });
import { lire, sauvegarder, supprimerCopie } from './sauvegarde';
import { addEntries, getState, setState } from './store';

beforeEach(() => {
  base.docs.clear(); base.echec = null;
  setState({ compte: { uid: 'u1', email: 'a@b.cm', nom: 'Awa', google: true }, prenom: 'Awa', code: true, empreinte: true, entries: [] });
  addEntries([{ date: '2026-05-01', kind: 'note', label: 'Note', detail: 'très privé' }]);
});

describe('sauvegarde en ligne (Firestore simulé)', () => {
  test('ce qui part est chiffré : aucun texte lisible, aucun e-mail, aucun code', async () => {
    const r = await sauvegarder('motdepasse1');
    expect(r.ok).toBe(true);
    const doc = JSON.stringify(base.docs.get('users/u1/backup/latest'));
    for (const secret of ['très privé', 'Awa', 'a@b.cm', 'empreinte', 'code', 'regles']) expect(doc).not.toContain(secret);
  });
  test('aller-retour : relecture avec le bon mot de passe', async () => {
    await sauvegarder('motdepasse1');
    const r = await lire('motdepasse1');
    expect(r.ok && 'restauration' in r.valeur && r.valeur.restauration.entries[0].detail).toBe('très privé');
    expect(r.ok && 'restauration' in r.valeur && r.valeur.restauration.reglages).toMatchObject({ prenom: 'Awa' });
  });
  test('mauvais mot de passe : refusé', async () => {
    await sauvegarder('motdepasse1');
    const r = await lire('mauvais-mot-de-passe');
    expect(r.ok && 'mauvaisMotDePasse' in r.valeur).toBe(true);
  });
  test('aucune sauvegarde', async () => {
    const r = await lire('motdepasse1');
    expect(r.ok && 'aucune' in r.valeur).toBe(true);
  });
  test('sans compte : refusé sans rien envoyer', async () => {
    setState({ compte: null });
    const r = await sauvegarder('motdepasse1');
    expect(r.ok).toBe(false); expect(base.docs.size).toBe(0);
  });
  test('erreurs en phrases simples', async () => {
    base.echec = Object.assign(new Error('PERMISSION_DENIED: Missing or insufficient permissions'), { code: 'permission-denied' });
    const r = await sauvegarder('motdepasse1');
    expect(!r.ok && r.message).toMatch(/règles Firestore/);
    base.echec = new Error('Unable to resolve host firestore.googleapis.com');
    const r2 = await sauvegarder('motdepasse1');
    expect(!r2.ok && r2.message).toMatch(/Pas de réseau/);
    expect(getState().sauvegardeLe).toBeNull();
  });
  test('suppression de la copie, même si elle n’existe plus', async () => {
    await sauvegarder('motdepasse1');
    expect((await supprimerCopie()).ok).toBe(true);
    expect(base.docs.size).toBe(0);
    expect((await supprimerCopie()).ok).toBe(true);
  });
});
