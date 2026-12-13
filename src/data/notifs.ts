import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { tr } from '../i18n/tr';
import { getAnalysis, getState } from './store';
import { iso, today } from './dates';
import { flagsOf, planReminders, KEYS } from '../domain/reminders';
import { rappelsVaccins } from '../domain/carnet';

const native = () => Capacitor.isNativePlatform();
const IDS = [1, 2, 3, 4, 5, 10, 11, 12, 13, 14].map((id) => ({ id }));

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
    // [NOUVEAU] rappels de vaccins du bébé (texte discret), si la personne les a demandés dans le carnet
    if (st.rappels[KEYS.vaccins]) for (const v of rappelsVaccins(st.naissance, st.vaccins, iso(today()))) plan.push({ id: v.id, title: 'Kiva', body: 'Un rendez-vous approche. Ouvrez Kiva quand vous voulez.', at: v.at });
    if (!plan.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: plan.map((p) => ({
        id: p.id, title: tr(p.title), body: tr(p.body),
        schedule: p.at ? { at: new Date(p.at), allowWhileIdle: false } : { on: { hour: p.daily!.hour, minute: p.daily!.minute }, allowWhileIdle: false },
      })),
    });
  } catch { /* les rappels ne doivent jamais bloquer l'application */ }
}
