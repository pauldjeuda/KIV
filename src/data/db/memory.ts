import type { Entry, KivaDb } from './types';

/** Base en mémoire (navigateur, tests). Avec `storageKey`, une copie est gardée dans le navigateur. */
export function memoryDb(storageKey?: string): KivaDb {
  let entries: Entry[] = [];
  let settings: Record<string, string> = {};
  const ls = typeof localStorage !== 'undefined' ? localStorage : undefined;
  if (storageKey && ls) {
    try {
      const raw = ls.getItem(storageKey);
      if (raw) { const o = JSON.parse(raw); entries = o.entries ?? []; settings = o.settings ?? {}; }
    } catch { /* copie illisible : on repart de zéro */ }
  }
  const save = () => { if (storageKey && ls) ls.setItem(storageKey, JSON.stringify({ entries, settings })); };
  return {
    async listEntries() { return entries.map((e) => ({ ...e })).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id); },
    async addEntries(es) { entries = [...entries.filter((e) => !es.some((n) => n.id === e.id)), ...es.map((e) => ({ ...e }))]; save(); },
    async updateEntry(id, patch) { entries = entries.map((e) => (e.id === id ? { ...e, ...patch } : e)); save(); },
    async removeEntries(ids) { entries = entries.filter((e) => !ids.includes(e.id)); save(); },
    async getSetting(key) { return key in settings ? settings[key] : null; },
    async setSetting(key, value) { settings[key] = value; save(); },
    async removeSetting(key) { delete settings[key]; save(); },
    async appliquer(ids, es, st) { entries = [...entries.filter((e) => !ids.includes(e.id) && !es.some((n) => n.id === e.id)), ...es.map((e) => ({ ...e }))]; settings = { ...settings, ...st }; save(); },
    async replaceAll(es, st) { entries = es.map((e) => ({ ...e })); settings = { ...settings, ...st }; save(); },
    async wipe() { entries = []; settings = {}; if (storageKey && ls) ls.removeItem(storageKey); },
  };
}
