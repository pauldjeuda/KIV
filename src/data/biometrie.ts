import { Capacitor } from '@capacitor/core';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';

/** Empreinte digitale du téléphone (Android). Dans le navigateur, elle n'existe pas.
 *  Le plugin n'est jamais renvoyé par une fonction async ni attendu (voir auth.ts). */
const plugin = () => (Capacitor.isNativePlatform() ? BiometricAuth : null);

export async function empreinteDisponible(): Promise<boolean> {
  try { const p = plugin(); if (!p) return false; return (await p.checkBiometry()).isAvailable; } catch { return false; }
}

/** Demande l'empreinte. Vrai seulement si le téléphone a reconnu la personne. */
export async function demanderEmpreinte(raison: string): Promise<boolean> {
  try {
    const p = plugin(); if (!p) return false;
    await p.authenticate({ reason: raison, cancelTitle: 'Utiliser mon code', allowDeviceCredential: false, androidTitle: 'Kiva', androidSubtitle: raison });
    return true;
  } catch { return false; }
}
