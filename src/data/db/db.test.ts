import { describe, it, expect, beforeEach, vi } from 'vitest';
import { memoryDb } from './memory';

const e = (id: number, date: string) => ({ id, date, kind: 'regles' as const, label: 'Règles', detail: '', flux: 'moyen' as const });

describe('base en mémoire : CRUD', () => {
  it('ajoute, liste triée, modifie, supprime', async () => {
    const db = memoryDb();
    await db.addEntries([e(2, '2026-03-02'), e(1, '2026-03-01')]);
    expect((await db.listEntries()).map((x) => x.id)).toEqual([1, 2]);
    await db.updateEntry(1, { detail: 'crampes' });
    expect((await db.listEntries())[0].detail).toBe('crampes');
    await db.removeEntries([1]);
    expect(await db.listEntries()).toHaveLength(1);
  });
  it('réglages et effacement complet', async () => {
    const db = memoryDb();
    await db.setSetting('a', '1');
    expect(await db.getSetting('a')).toBe('1');
    await db.removeSetting('a');
    expect(await db.getSetting('a')).toBeNull();
    await db.addEntries([e(1, '2026-03-01')]); await db.setSetting('b', '2');
    await db.wipe();
    expect(await db.listEntries()).toEqual([]);
    expect(await db.getSetting('b')).toBeNull();
  });
});

describe('store sur la base', () => {
  let useDb: (d: ReturnType<typeof memoryDb>) => void;
  beforeEach(async () => { vi.resetModules(); localStorage.clear(); ({ useDb } = await import('./index')); });
  it('reprend l\'ancien état sans le faux cycle', async () => {
    localStorage.setItem('CapacitorStorage.kiva.state', JSON.stringify({ cycleStart: '2026-01-01', mode: 'grossesse', entries: [e(5, '2026-02-01')] }));
    const db = memoryDb(); useDb(db);
    const s = await import('../store');
    await s.loadState();
    expect(s.getState().mode).toBe('grossesse');
    expect(s.getState().entries).toHaveLength(1);
    expect('cycleStart' in s.getState()).toBe(false);
    expect(await db.getSetting('mode')).toBe('"grossesse"');
    expect(localStorage.getItem('CapacitorStorage.kiva.state')).toBeNull();
  });
  it('enregistre, modifie, supprime et efface', async () => {
    const db = memoryDb(); useDb(db);
    const s = await import('../store');
    await s.loadState();
    s.addEntries([{ date: '2026-03-01', kind: 'regles', label: 'Règles', detail: '', flux: 'moyen' }]);
    await new Promise((r) => setTimeout(r, 0));
    const id = (await db.listEntries())[0].id;
    s.editEntry(id, { detail: 'x' });
    await new Promise((r) => setTimeout(r, 0));
    expect((await db.listEntries())[0].detail).toBe('x');
    s.removeEntry(id);
    await new Promise((r) => setTimeout(r, 0));
    expect(await db.listEntries()).toHaveLength(0);
    s.setState({ mode: 'naissance' });
    await s.wipeState();
    expect(s.getState().mode).toBe('cycle');
  });
});
