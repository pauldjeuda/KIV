import { Capacitor } from '@capacitor/core';

/** Connexion du téléphone. Dans le navigateur : l'état du navigateur. En cas de doute, on suppose qu'il y a du réseau. */
export async function enLigne(): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) return (await (await import('@capacitor/network')).Network.getStatus()).connected;
  } catch { /* on suppose le réseau */ }
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

/** Appelle `f(connecté)` à chaque changement. Renvoie la fonction qui arrête l'écoute. */
export function surChangement(f: (connecte: boolean) => void): () => void {
  let stop = () => {};
  if (Capacitor.isNativePlatform()) {
    void import('@capacitor/network').then(async ({ Network }) => { const h = await Network.addListener('networkStatusChange', (s) => f(s.connected)); stop = () => void h.remove(); });
  } else {
    const on = () => f(true), off = () => f(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    stop = () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }
  return () => stop();
}
