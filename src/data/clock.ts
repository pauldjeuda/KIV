import { App as CapApp } from '@capacitor/app';
import { getState, refreshToday } from './store';
import { iso, today } from './dates';

/** Relit la date au retour dans l'application et à minuit. */
export function startClock() {
  let day = iso(today());
  const check = () => { const d = iso(today()); if (d !== day) { day = d; refreshToday(); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  // verrouillage : après 30 secondes en arrière-plan, l'écran du code revient
  let left = 0;
  const away = () => { left = Date.now(); };
  const back = () => { check(); if (left && Date.now() - left >= 30000 && getState().code) window.dispatchEvent(new Event('kiva:lock')); left = 0; };
  void CapApp.addListener('pause', away).catch(() => undefined);
  void CapApp.addListener('resume', back).catch(() => undefined);
  window.setInterval(check, 30000); // couvre minuit si l'app reste ouverte
}
