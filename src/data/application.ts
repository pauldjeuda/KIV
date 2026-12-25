import { Capacitor, registerPlugin } from '@capacitor/core';
import { surIphone } from './plateforme';

type KivaAppApi = { info(): Promise<{ edition: string }>; masquer(o: { actif: boolean }): Promise<void>; arreterPush(): Promise<void> };
const KivaApp = registerPlugin<KivaAppApi>('KivaApp');
const android = () => Capacitor.isNativePlatform() && !surIphone();

/** « play » : installée depuis Google Play, « direct » : fichier APK. */
export async function edition(): Promise<string> { if (!android()) return 'direct'; try { return (await KivaApp.info()).edition; } catch { return 'direct'; } }
let actuel: boolean | null = null;
/** Avec un code, le contenu ne se voit ni dans les applications récentes ni dans une capture d'écran (Android). Sur iPhone, l'écran est toujours caché dans la liste. */
export function masquerEcran(actif: boolean) {
  if (!android() || actuel === actif) return;
  actuel = actif; void KivaApp.masquer({ actif }).catch(() => { actuel = null; });
}
/** Empêche Firebase de recréer un identifiant tout seul après son effacement. */
export const arreterPush = () => (android() ? KivaApp.arreterPush() : Promise.resolve());
