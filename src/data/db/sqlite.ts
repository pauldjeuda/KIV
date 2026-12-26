import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import type { Entry, KivaDb } from './types';
import { MIGRATIONS } from './types';

const NAME = 'kiva';

/** Phrase secrète aléatoire, rangée par le plugin dans le coffre sécurisé d'Android (Keystore). */
function newSecret() {
  const b = new Uint8Array(32); crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

type Row = { id: number; date: string; kind: Entry['kind']; label: string; detail: string; flux: Entry['flux'] | null };
const fromRow = (r: Row): Entry => ({ id: r.id, date: r.date, kind: r.kind, label: r.label, detail: r.detail, ...(r.flux ? { flux: r.flux } : {}) });

export async function sqliteDb(): Promise<KivaDb> {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  if (!(await sqlite.isSecretStored()).result) await sqlite.setEncryptionSecret(newSecret());
  let db: SQLiteDBConnection;
  const consistent = (await sqlite.checkConnectionsConsistency()).result;
  const exists = (await sqlite.isConnection(NAME, false)).result;
  db = consistent && exists ? await sqlite.retrieveConnection(NAME, false) : await sqlite.createConnection(NAME, true, 'secret', 1, false);
  await db.open();

  // migrations : la version de la base est gardée dans user_version
  const v = Number(((await db.query('PRAGMA user_version;')).values?.[0] as { user_version?: number } | undefined)?.user_version ?? 0);
  for (let i = v; i < MIGRATIONS.length; i++) {
    await db.execute(MIGRATIONS[i]);
    await db.execute(`PRAGMA user_version = ${i + 1};`);
  }

  return {
    async listEntries() {
      const r = await db.query('SELECT id, date, kind, label, detail, flux FROM entries ORDER BY date, id;');
      return ((r.values ?? []) as Row[]).map(fromRow);
    },
    async addEntries(es) {
      if (!es.length) return;
      await db.executeSet(es.map((e) => ({
        statement: 'INSERT OR REPLACE INTO entries (id, date, kind, label, detail, flux) VALUES (?, ?, ?, ?, ?, ?);',
        values: [e.id, e.date, e.kind, e.label, e.detail, e.flux ?? null],
      })));
    },
    async updateEntry(id, patch) {
      const keys = (['date', 'kind', 'label', 'detail', 'flux'] as const).filter((k) => k in patch);
      if (!keys.length) return;
      await db.run(`UPDATE entries SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?;`, [...keys.map((k) => (patch as Record<string, unknown>)[k] ?? null), id]);
    },
    async removeEntries(ids) {
      if (!ids.length) return;
      await db.executeSet(ids.map((id) => ({ statement: 'DELETE FROM entries WHERE id = ?;', values: [id] })));
    },
    async getSetting(key) {
      const r = await db.query('SELECT value FROM settings WHERE key = ?;', [key]);
      return (r.values?.[0] as { value: string } | undefined)?.value ?? null;
    },
    async setSetting(key, value) { await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', [key, value]); },
    async removeSetting(key) { await db.run('DELETE FROM settings WHERE key = ?;', [key]); },
    async appliquer(ids, es, st) {
      const set = [
        ...ids.map((id) => ({ statement: 'DELETE FROM entries WHERE id = ?;', values: [id] })),
        ...es.map((e) => ({ statement: 'INSERT OR REPLACE INTO entries (id, date, kind, label, detail, flux) VALUES (?, ?, ?, ?, ?, ?);', values: [e.id, e.date, e.kind, e.label, e.detail, e.flux ?? null] })),
        ...Object.entries(st).map(([k, v]) => ({ statement: 'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', values: [k, v] })),
      ];
      if (set.length) await db.executeSet(set, true);
    },
    async replaceAll(es, st) {
      // executeSet ouvre une transaction : en cas d'erreur, rien n'est modifié
      await db.executeSet([
        { statement: 'DELETE FROM entries WHERE id IS NOT NULL;', values: [] },
        ...es.map((e) => ({
          statement: 'INSERT OR REPLACE INTO entries (id, date, kind, label, detail, flux) VALUES (?, ?, ?, ?, ?, ?);',
          values: [e.id, e.date, e.kind, e.label, e.detail, e.flux ?? null],
        })),
        ...Object.entries(st).map(([k, v]) => ({ statement: 'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', values: [k, v] })),
      ], true);
    },
    async wipe() {
      // 1. tout vider, puis 2. supprimer le fichier. AVANT closeConnection : une fois la connexion oubliée, le module refuse de supprimer la base.
      let vide = true, erreur: unknown;
      await db.executeSet([{ statement: 'DELETE FROM entries WHERE id IS NOT NULL;', values: [] }, { statement: 'DELETE FROM settings WHERE key IS NOT NULL;', values: [] }], true).catch((e) => { vide = false; erreur = e; });
      await CapacitorSQLite.deleteDatabase({ database: NAME, readonly: false }).catch((e) => { console.error('Fichier de la base non supprimé', e); if (!vide) throw erreur; });
      // si les deux échouent, l'erreur remonte : on n'annonce jamais un effacement qui n'a pas eu lieu
      await sqlite.closeConnection(NAME, false).catch(() => undefined);
    },
  };
}
