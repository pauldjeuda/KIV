import { Capacitor } from '@capacitor/core';
import type { KivaDb } from './types';
import { memoryDb } from './memory';

export type { Entry, KivaDb, Kind } from './types';
export { memoryDb };

let current: Promise<KivaDb> | null = null;
/** Ouvre la base : SQLite chiffré sur le téléphone, mémoire (copie dans le navigateur) ailleurs. */
export function openDb(): Promise<KivaDb> {
  if (!current) {
    const p: Promise<KivaDb> = Capacitor.isNativePlatform()
      ? import('./sqlite').then((m) => m.sqliteDb())
      : Promise.resolve(memoryDb('kiva.db.web'));
    current = p;
    // une ouverture ratée n'est pas gardée : le prochain accès réessaie vraiment
    p.catch(() => { if (current === p) current = null; });
  }
  return current;
}
/** Après un effacement, la base sera rouverte (neuve) au prochain accès. */
export function forgetDb() { current = null; }
/** Pour les tests : impose une base. */
export function useDb(db: KivaDb) { current = Promise.resolve(db); }
