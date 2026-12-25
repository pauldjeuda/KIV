import { expect, it, vi } from 'vitest';
vi.mock('@capacitor/core', async (orig) => ({ ...(await orig<typeof import('@capacitor/core')>()), Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios', isPluginAvailable: () => false } }));
import { connecterGoogle } from './auth';
import { demanderCode } from './codeMail';
import { changerIcone } from './icone';
import { installationPossible } from './installation';
import { miseAJourDisponible } from './miseajour';
import { COMPTES_IPHONE } from './plateforme';

it('iPhone sans Firebase : un message clair, aucun envoi, aucune mise à jour APK', async () => {
  const reseau = vi.spyOn(globalThis, 'fetch');
  expect(await connecterGoogle()).toMatchObject({ ok: false, message: COMPTES_IPHONE });
  expect(await demanderCode('a@b.cm')).toMatchObject({ ok: false, message: COMPTES_IPHONE });
  expect(await miseAJourDisponible()).toBeNull(); expect(installationPossible()).toBe(false); expect(await changerIcone(true)).toBe(false);
  expect(reseau).not.toHaveBeenCalled();
});
