import { App as CapApp } from '@capacitor/app';
import { refreshToday } from './store';
import { iso, today } from './dates';

/** Relit la date au retour dans l'application et à minuit. */
export function startClock() {
  let day = iso(today());
  const check = () => { const d = iso(today()); if (d !== day) { day = d; refreshToday(); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  void CapApp.addListener('resume', check).catch(() => undefined);
  window.setInterval(check, 30000); // couvre minuit si l'app reste ouverte
}
