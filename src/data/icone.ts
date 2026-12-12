import { Capacitor, registerPlugin } from '@capacitor/core';

type KivaIconApi = { set(o: { discret: boolean }): Promise<{ discret: boolean }>; get(): Promise<{ discret: boolean }> };
const KivaIcon = registerPlugin<KivaIconApi>('KivaIcon');

/** Change l'icône et le nom sur l'écran d'accueil du téléphone. Sans effet dans le navigateur. */
export async function changerIcone(discret: boolean): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try { return (await KivaIcon.set({ discret })).discret === discret; } catch { return false; }
}
