import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getAnalysis, getState } from './store';
import { iso, today } from './dates';
import { flagsOf, planReminders } from '../domain/reminders';

const native = () => Capacitor.isNativePlatform();
const IDS = [1, 2, 3, 4, 5].map((id) => ({ id }));

/** Demande la permission Android (vraie boîte de dialogue). */
export async function askNotificationPermission(): Promise<boolean> {
  if (!native()) return true;
  try { return (await LocalNotifications.requestPermissions()).display === 'granted'; } catch { return false; }
}
export async function cancelAllNotifications() {
  if (!native()) return;
  try { await LocalNotifications.cancel({ notifications: IDS }); } catch { /* rien à annuler */ }
}
/** Reprogramme les rappels d'après les choix et les prévisions actuelles. */
export async function syncNotifications() {
  if (!native()) return;
  try {
    await cancelAllNotifications();
    const st = getState();
    const now = new Date();
    const plan = planReminders(flagsOf(st.rappels), getAnalysis(st), iso(today()), `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
    if (!plan.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: plan.map((p) => ({
        id: p.id, title: p.title, body: p.body,
        schedule: p.at ? { at: new Date(p.at), allowWhileIdle: false } : { on: { hour: p.daily!.hour, minute: p.daily!.minute }, allowWhileIdle: false },
      })),
    });
  } catch { /* les rappels ne doivent jamais bloquer l'application */ }
}
