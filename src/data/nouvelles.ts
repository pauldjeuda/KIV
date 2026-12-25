/**
 * « Nouvelles de Kiva » : annonces identiques pour tout le monde (nouvelle version, panne), envoyées depuis Firebase.
 * Jamais un rappel de santé, jamais un groupe de santé : Google saurait qui est enceinte. Éteint par défaut ; aucun identifiant n'est créé avant l'accord.
 * iPhone : pas encore, il faut le programme payant d'Apple (docs/NOTIFICATIONS.md).
 */
import { Capacitor } from '@capacitor/core';
import { FirebaseMessaging } from '@capacitor-firebase/messaging';
import { estAnglais } from '../i18n/lang';
import { tr } from '../i18n/tr';
import { arreterPush } from './application';
import { surIphone } from './plateforme';
import { getState, setState } from './store';

export const SUJETS = ['infos_fr', 'infos_en'] as const;
const sujet = () => SUJETS[estAnglais ? 1 : 0];
export const nouvellesPossibles = () => Capacitor.isNativePlatform() && !surIphone();
const limite = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, non) => setTimeout(() => non(new Error('délai')), 20_000))]);

export async function activerNouvelles(): Promise<'ok' | 'refus' | 'reseau'> {
  try {
    if ((await FirebaseMessaging.requestPermissions()).receive !== 'granted') return 'refus';
    await FirebaseMessaging.createChannel({ id: 'infos', name: tr('Nouvelles de Kiva'), importance: 3, visibility: 0 });
    await limite(FirebaseMessaging.getToken()); // le jeton n'est ni lu, ni gardé, ni relié au compte
    await limite(FirebaseMessaging.subscribeToTopic({ topic: sujet() }));
    setState({ nouvelles: true }); return 'ok';
  } catch { await couper(); return 'reseau'; }
}
async function couper() {
  try { await arreterPush(); await limite(FirebaseMessaging.deleteToken()); return true; } catch { return false; }
}
/** L'identifiant est supprimé chez Google : les abonnements partent avec lui. Sans réseau, on réessaie au prochain démarrage. */
export async function arreterNouvelles() { const etait = getState().nouvelles; if (!etait || !nouvellesPossibles()) return; setState({ nouvelles: false, nouvellesAEffacer: true }); if (await couper()) setState({ nouvellesAEffacer: false }); }
/** Au démarrage : finit un arrêt fait sans réseau, et suit un changement de langue. */
export async function reprendreNouvelles() {
  if (!nouvellesPossibles()) return; const st = getState();
  if (st.nouvellesAEffacer) { if (await couper()) setState({ nouvellesAEffacer: false }); return; }
  if (st.nouvelles) try { await FirebaseMessaging.unsubscribeFromTopic({ topic: SUJETS.find((x) => x !== sujet())! }); await FirebaseMessaging.subscribeToTopic({ topic: sujet() }); } catch { /* au prochain démarrage */ }
}
