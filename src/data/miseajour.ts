import { Capacitor } from '@capacitor/core';
import { lireVersion, plusRecente, type MajInfo } from '../domain/update';

const URL_VERSION = 'https://firestore.googleapis.com/v1/projects/kiva-441ac/databases/(default)/documents/config/version';

/** Numéro de version installé (Android : versionCode). Dans le navigateur : inconnu, donc jamais de mise à jour proposée. */
async function versionInstallee(): Promise<number> {
  if (!Capacitor.isNativePlatform()) return NaN;
  try { return Number((await (await import('@capacitor/app')).App.getInfo()).build); } catch { return NaN; }
}

/** Renvoie la mise à jour disponible, ou null (à jour, hors connexion, document absent : jamais d'erreur visible). */
export async function miseAJourDisponible(): Promise<MajInfo | null> {
  try {
    const installee = await versionInstallee();
    if (!Number.isFinite(installee)) return null;
    const ctrl = new AbortController(); const t = window.setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(URL_VERSION, { signal: ctrl.signal, cache: 'no-store' }).finally(() => window.clearTimeout(t));
    if (!r.ok) return null;
    const info = lireVersion(await r.json());
    return plusRecente(info, installee) ? info : null;
  } catch { return null; }
}

export async function ouvrirLien(url: string) {
  if (!/^https:\/\//.test(url)) return;
  if (Capacitor.isNativePlatform()) { try { await (await import('@capacitor/app-launcher')).AppLauncher.openUrl({ url }); return; } catch { /* repli */ } }
  window.open(url, '_blank', 'noopener');
}
