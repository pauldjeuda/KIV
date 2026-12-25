import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { estAnglais } from '../i18n/lang';

/** Lecture à voix haute avec la voix du téléphone : rien n'est envoyé, et cela marche sans réseau si la voix est installée. */
let jeton = 0;
// aucune voix de téléphone ne parle ces langues : on garde celle de la langue de base
const lang = () => (estAnglais ? 'en-US' : 'fr-FR');
const web = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
export const voixPossible = () => Capacitor.isNativePlatform() || !!web();
function direWeb(t: string) {
  return new Promise<void>((ok, ko) => { const s = web(); if (!s) { ko(new Error('voix')); return; } const u = new SpeechSynthesisUtterance(t); u.lang = lang(); u.rate = 0.95; u.onend = () => ok(); u.onerror = () => ko(new Error('voix')); s.speak(u); });
}
/** Lit les morceaux l'un après l'autre. Renvoie faux si la voix manque sur ce téléphone. */
export async function lireAVoixHaute(morceaux: string[]): Promise<boolean> {
  await arreterVoix(); const moi = ++jeton;
  try {
    for (const m of morceaux) { if (moi !== jeton) return true; if (Capacitor.isNativePlatform()) await TextToSpeech.speak({ text: m, lang: lang(), rate: 0.95 }); else await direWeb(m); }
    return true;
  } catch { return moi !== jeton; }
}
export async function arreterVoix() { jeton++; try { if (Capacitor.isNativePlatform()) await TextToSpeech.stop(); else web()?.cancel(); } catch { /* rien */ } }
