import { Capacitor } from '@capacitor/core';

/** Empreinte digitale du téléphone (Android). Dans le navigateur, elle n'existe pas. */
async function plugin() {
  if (!Capacitor.isNativePlatform()) return null;
  return (await import('@aparajita/capacitor-biometric-auth')).BiometricAuth;
}

export async function empreinteDisponible(): Promise<boolean> {
  try { const p = await plugin(); if (!p) return false; return (await p.checkBiometry()).isAvailable; } catch { return false; }
}

/** Demande l'empreinte. Vrai seulement si le téléphone a reconnu la personne. */
export async function demanderEmpreinte(raison: string): Promise<boolean> {
  try {
    const p = await plugin(); if (!p) return false;
    await p.authenticate({ reason: raison, cancelTitle: 'Utiliser mon code', allowDeviceCredential: false, androidTitle: 'Kiva', androidSubtitle: raison });
    return true;
  } catch { return false; }
}
