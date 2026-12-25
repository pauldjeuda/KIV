import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { tr } from '../i18n/tr';
import { getAnalysis, getState } from './store';
import { iso, today } from './dates';
import { flagsOf, ID_RDV, KEYS, MAX_RDV, planReminders, rappelsRdv } from '../domain/reminders';
import { MAX_ENFANTS, rappelsEnfants } from '../domain/enfants';
import { rappelsContraception } from '../domain/contraception';

const native = () => Capacitor.isNativePlatform();
// 1 à 8 : règles, humeur, eau, contraception ; puis 10 numéros par enfant suivi (10 à 19, 20 à 29…)
const IDS = [1, 2, 3, 4, 5, 6, 7, 8, ...Array.from({ length: MAX_ENFANTS }, (_, i) => Array.from({ length: 10 }, (_x, k) => 10 + 10 * i + k)).flat(), ...Array.from({ length: MAX_RDV }, (_, i) => ID_RDV + i)].map((id) => ({ id }));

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
    if (st.rappels[KEYS.vaccins]) for (const v of rappelsEnfants(st, iso(today()))) plan.push({ id: v.id, title: 'Kiva', body: 'Un rendez-vous approche. Ouvrez Kiva quand vous voulez.', at: v.at });
    if (st.rappels[KEYS.rdv]) for (const r of rappelsRdv([...st.rdv, ...st.visites.filter((v) => v.date > iso(today())).map((v) => ({ date: v.date, fait: false }))], `${iso(today())}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)) plan.push({ ...r, title: 'Kiva', body: 'Un rendez-vous approche. Ouvrez Kiva quand vous voulez.' });
    if (st.rappels[KEYS.contraception]) for (const c of rappelsContraception(st.contraception, iso(today()))) plan.push({ ...c, title: 'Kiva', body: 'Un rappel pour vous. Ouvrez Kiva quand vous voulez.' });
    if (!plan.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: plan.map((p) => ({
        id: p.id, title: tr(p.title), body: tr(p.body),
        schedule: p.at ? { at: new Date(p.at), allowWhileIdle: false } : { on: { hour: p.daily!.hour, minute: p.daily!.minute }, allowWhileIdle: false },
      })),
    });
  } catch { /* les rappels ne doivent jamais bloquer l'application */ }
}
