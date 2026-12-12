import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { buildExport } from '../domain/exporter';
import { getState, visibleEntries } from './store';

const FILE = 'kiva-donnees.json';

/** Écrit le fichier d'export, le propose au partage (Android), puis le supprime du cache. */
export async function exportData() {
  const { entries: _all, ...settings } = getState(); void _all;
  const json = buildExport(visibleEntries(), settings, new Date().toISOString());
  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = FILE; a.click();
    return;
  }
  const { uri } = await Filesystem.writeFile({ path: FILE, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try { await Share.share({ title: 'Mes données Kiva', url: uri, dialogTitle: 'Exporter mes données' }); }
  finally { await Filesystem.deleteFile({ path: FILE, directory: Directory.Cache }).catch(() => undefined); }
}
/** Supprime les fichiers laissés par l'application (suppression complète). */
export async function removeExportFiles() {
  if (!Capacitor.isNativePlatform()) return;
  await Filesystem.deleteFile({ path: FILE, directory: Directory.Cache }).catch(() => undefined);
}
