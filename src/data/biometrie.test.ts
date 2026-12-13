import { describe, expect, test, vi } from 'vitest';

vi.mock('@capacitor/core', async (orig) => ({ ...(await orig<typeof import('@capacitor/core')>()), Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } }));
vi.mock('@aparajita/capacitor-biometric-auth', () => {
  const impl: Record<string, unknown> = { checkBiometry: async () => ({ isAvailable: true }), authenticate: async () => undefined };
  return { BiometricAuth: new Proxy({}, { get: (_, prop: string) => (prop === 'then' ? () => new Promise(() => {}) : impl[prop]) }) };
});
import { demanderEmpreinte, empreinteDisponible } from './biometrie';

describe('empreinte (plugin à la manière de Capacitor)', () => {
  test('disponible, sans rester bloqué', async () => { expect(await empreinteDisponible()).toBe(true); });
  test('demande acceptée', async () => { expect(await demanderEmpreinte('Ouvrir Kiva')).toBe(true); });
});
