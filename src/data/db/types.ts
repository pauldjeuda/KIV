import type { Flux } from '../../domain/periods';

export type Kind = 'regles' | 'symptomes' | 'humeur' | 'note' | 'intimite';
export type Entry = { id: number; date: string; kind: Kind; label: string; detail: string; flux?: Flux };

/** Accès aux données : une seule interface, deux réalisations (SQLite chiffré sur le téléphone, mémoire ailleurs). */
export interface KivaDb {
  listEntries(): Promise<Entry[]>;
  addEntries(es: Entry[]): Promise<void>;
  updateEntry(id: number, patch: Partial<Omit<Entry, 'id'>>): Promise<void>;
  removeEntries(ids: number[]): Promise<void>;
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<void>;
  removeSetting(key: string): Promise<void>;
  /** Remplace toutes les saisies et les réglages donnés, en une seule transaction : tout passe, ou rien ne change. */
  replaceAll(es: Entry[], settings: Record<string, string>): Promise<void>;
  /** Efface réellement toutes les données (et le fichier de base sur le téléphone). */
  wipe(): Promise<void>;
}

/** Migrations : la version N de la base = les N premières entrées exécutées. */
export const MIGRATIONS: string[] = [
  `CREATE TABLE entries (
     id INTEGER PRIMARY KEY,
     date TEXT NOT NULL,
     kind TEXT NOT NULL,
     label TEXT NOT NULL DEFAULT '',
     detail TEXT NOT NULL DEFAULT '',
     flux TEXT
   );
   CREATE INDEX entries_date ON entries(date);
   CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`,
];
