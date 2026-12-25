import { Capacitor } from '@capacitor/core';
import { surIphone } from './plateforme';
import { edition } from './application';
import { lireRelease, plusRecente, type MajInfo } from '../domain/update';

const URL_RELEASE = 'https://api.github.com/repos/pauldjeuda/KIV/releases/latest';

/** Numéro de version installé (Android : versionCode). Dans le navigateur : inconnu, donc jamais de mise à jour proposée. */
async function versionInstallee(): Promise<number> {
  // iPhone : une application ne peut pas s'installer elle-même, donc aucune mise à jour n'est proposée
  if (!Capacitor.isNativePlatform() || surIphone()) return NaN;
  try { return Number((await (await import('@capacitor/app')).App.getInfo()).build); } catch { return NaN; }
}

/** Renvoie la mise à jour disponible, ou null (à jour, hors connexion, réponse douteuse : jamais d'erreur visible). */
export async function miseAJourDisponible(): Promise<MajInfo | null> {
  try {
    if (await edition() === 'play') return null; // Google Play s'occupe des mises à jour
    const installee = await versionInstallee();
    if (!Number.isFinite(installee)) return null;
    const ctrl = new AbortController(); const t = window.setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(URL_RELEASE, { signal: ctrl.signal, cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } }).finally(() => window.clearTimeout(t));
    if (!r.ok) return null;
    const info = lireRelease(await r.json());
    return plusRecente(info, installee) ? info : null;
  } catch { return null; }
}

export async function ouvrirLien(url: string) {
  if (!/^https:\/\//.test(url)) return;
  if (Capacitor.isNativePlatform()) { try { await (await import('@capacitor/app-launcher')).AppLauncher.openUrl({ url }); return; } catch { /* repli */ } }
  window.open(url, '_blank', 'noopener');
}
