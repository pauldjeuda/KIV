import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { surIphone } from './plateforme';
import { lireSha, memeSha, type MajInfo } from '../domain/update';

type KivaUpdateApi = {
  peutInstaller(): Promise<{ autorise: boolean }>;
  ouvrirReglages(): Promise<void>;
  sha256(): Promise<{ sha256: string; taille: number }>;
  installer(): Promise<void>;
  nettoyer(): Promise<void>;
};
const KivaUpdate = registerPlugin<KivaUpdateApi>('KivaUpdate');
const FICHIER = 'kiva-update.apk'; // le même nom est imposé côté Android

export type Etape = 'autorisation' | 'telechargement' | 'verification' | 'installation';
export type Issue = { ok: true } | { ok: false; etape: Etape | 'reseau'; message: string };

export const installationPossible = () => Capacitor.isNativePlatform() && !surIphone() && Capacitor.isPluginAvailable?.('KivaUpdate') !== false;
export async function autorise(): Promise<boolean> { try { return (await KivaUpdate.peutInstaller()).autorise; } catch { return false; } }
export const ouvrirReglagesInstallation = () => KivaUpdate.ouvrirReglages().catch(() => undefined);
/** Supprime un ancien fichier téléchargé (à l'ouverture de l'application). */
export const nettoyer = () => (installationPossible() ? KivaUpdate.nettoyer().catch(() => undefined) : Promise.resolve());

async function shaAttendu(info: MajInfo): Promise<string | null> {
  if (info.sha256) return info.sha256;
  if (!info.shaUrl) return null;
  const r = await CapacitorHttp.get({ url: info.shaUrl, responseType: 'text' });
  return typeof r.data === 'string' ? lireSha(r.data) : null;
}

/** Télécharge, vérifie la somme de contrôle, puis lance l'installateur d'Android. `progres` reçoit un nombre de 0 à 100. */
export async function telechargerEtInstaller(info: MajInfo, progres: (pct: number) => void): Promise<Issue> {
  let ecoute: { remove: () => Promise<void> } | null = null;
  try {
    await KivaUpdate.nettoyer();
    ecoute = await Filesystem.addListener('progress', (p) => { if (p.contentLength > 0) progres(Math.min(100, Math.round((p.bytes / p.contentLength) * 100))); });
    try { await Filesystem.downloadFile({ url: info.apkUrl, path: FICHIER, directory: Directory.Cache, progress: true }); }
    catch { await KivaUpdate.nettoyer(); return { ok: false, etape: 'telechargement', message: 'Le téléchargement n’a pas abouti. Vérifiez votre connexion et réessayez.' }; }
    const attendu = await shaAttendu(info).catch(() => null);
    const recu = (await KivaUpdate.sha256()).sha256;
    if (!memeSha(attendu, recu)) { await KivaUpdate.nettoyer(); return { ok: false, etape: 'verification', message: 'Le fichier reçu est incomplet ou ne correspond pas : il n’a pas été installé.' }; }
    progres(100);
    await KivaUpdate.installer();
    return { ok: true };
  } catch { return { ok: false, etape: 'installation', message: 'L’installation n’a pas pu démarrer. Réessayez.' }; }
  finally { await ecoute?.remove().catch(() => undefined); }
}
