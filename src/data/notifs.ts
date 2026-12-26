import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { tr } from '../i18n/tr';
import { getAnalysis, getState } from './store';
import { iso, today } from './dates';
import { surIphone } from './plateforme';
import { planifier } from '../domain/rappels';

const native = () => Capacitor.isNativePlatform();
/** Canal Android des rappels : contenu privé sur l'écran verrouillé. Ses réglages ne changent plus une fois créé. */
export const CANAL_RAPPELS = 'rappels';
const canal = async () => { if (!surIphone()) await LocalNotifications.createChannel({ id: CANAL_RAPPELS, name: tr('Rappels'), importance: 4, visibility: 0 }); };
/** Avec l'icône discrète, le titre non plus ne dit pas « Kiva ». */
const titre = () => (getState().iconeDiscrete ? tr('Rappel') : 'Kiva');
/** Le logo Kiva, ou une simple cloche avec l'icône discrète (Android ; l'iPhone montre l'icône de l'application). */
const icone = () => (getState().iconeDiscrete ? 'ic_rappel' : 'ic_kiva');
const texte = (t: string) => (getState().iconeDiscrete ? tr(t.replace(' Ouvrez Kiva quand vous voulez.', '')) : tr(t));

/** Demande la permission Android (vraie boîte de dialogue). */
export async function askNotificationPermission(): Promise<boolean> {
  if (!native()) return true;
  try { return (await LocalNotifications.requestPermissions()).display === 'granted'; } catch { return false; }
}
export async function cancelAllNotifications() {
  if (!native()) return;
  try { const { notifications } = await LocalNotifications.getPending(); if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) }); } catch { /* rien à annuler */ }
}
let file: Promise<void> = Promise.resolve();
/** Reprogramme les rappels d'après les choix et les prévisions actuelles. L'un après l'autre : deux reprises en même temps se gêneraient. */
export function syncNotifications(): Promise<void> { file = file.then(reprogrammer, reprogrammer); return file; }
async function reprogrammer() {
  if (!native()) return;
  try {
    await cancelAllNotifications();
    const st = getState(), now = new Date();
    const plan = planifier(st, getAnalysis(st), iso(today()), `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
    if (!plan.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
    await canal();
    await LocalNotifications.schedule({
      // heure approximative : une heure exacte demanderait une permission spéciale et ouvrirait les réglages d'Android
      notifications: plan.map((p) => ({
        id: p.id, title: titre(), body: texte(p.body), channelId: CANAL_RAPPELS, smallIcon: icone(), isExactNotification: false,
        schedule: p.at ? { at: new Date(p.at), allowWhileIdle: true } : { on: { hour: p.daily!.hour, minute: p.daily!.minute }, allowWhileIdle: true },
      })),
    });
  } catch (e) { console.error('Rappels non programmés', e); /* les rappels ne doivent jamais bloquer l'application */ }
}
/** Un rappel tout de suite, pour vérifier que le téléphone les laisse passer. */
export async function essayerRappel(): Promise<boolean> {
  if (!(await askNotificationPermission())) return false;
  if (!native()) return true;
  try { await canal(); await LocalNotifications.schedule({ notifications: [{ id: 999, title: titre(), body: texte('Un rappel pour vous. Ouvrez Kiva quand vous voulez.'), channelId: CANAL_RAPPELS, smallIcon: icone(), isExactNotification: false }] }); return true; } catch { return false; }
}
