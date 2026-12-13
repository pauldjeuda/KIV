import { beforeEach, describe, expect, test, vi } from 'vitest';

const n = vi.hoisted(() => ({ appels: [] as string[], shaFichier: 'a'.repeat(64), echecTelechargement: false, shaTexte: '' as unknown, progres: null as null | ((p: { bytes: number; contentLength: number }) => void) }));
vi.mock('@capacitor/core', async (orig) => ({
  ...(await orig<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
  CapacitorHttp: { get: async () => ({ data: n.shaTexte }) },
  registerPlugin: () => ({
    peutInstaller: async () => ({ autorise: true }), ouvrirReglages: async () => { n.appels.push('reglages'); },
    sha256: async () => ({ sha256: n.shaFichier, taille: 1 }), installer: async () => { n.appels.push('installer'); }, nettoyer: async () => { n.appels.push('nettoyer'); },
  }),
}));
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: {
    addListener: async (_: string, f: typeof n.progres) => { n.progres = f; return { remove: async () => { n.appels.push('ecoute-fermee'); } }; },
    downloadFile: async ({ url, path }: { url: string; path: string }) => { n.appels.push(`dl:${path}:${url.slice(0, 19)}`); if (n.echecTelechargement) throw new Error('réseau'); n.progres?.({ bytes: 50, contentLength: 100 }); },
  },
}));
import { telechargerEtInstaller } from './installation';

const H = 'a'.repeat(64);
const info = { versionCode: 99, version: '0.1.99', apkUrl: 'https://github.com/pauldjeuda/KIV/releases/download/v0.1.99/Kiva-v0.1.99.apk', sha256: H as string | null, shaUrl: null as string | null, taille: 100 };
beforeEach(() => { n.appels = []; n.shaFichier = H; n.echecTelechargement = false; n.shaTexte = ''; n.progres = null; });

describe('téléchargement et installation', () => {
  test('somme correcte : l’installateur est lancé, la progression est donnée', async () => {
    const pct: number[] = [];
    const r = await telechargerEtInstaller(info, (p) => pct.push(p));
    expect(r.ok).toBe(true);
    expect(n.appels).toContain('installer'); expect(pct).toEqual([50, 100]);
    expect(n.appels).toContain('ecoute-fermee');
  });
  test('somme différente : rien n’est installé, le fichier est supprimé', async () => {
    n.shaFichier = 'b'.repeat(64);
    const r = await telechargerEtInstaller(info, () => {});
    expect(r).toMatchObject({ ok: false, etape: 'verification' });
    expect(n.appels).not.toContain('installer');
    expect(n.appels.filter((a) => a === 'nettoyer').length).toBeGreaterThanOrEqual(2);
  });
  test('somme lue dans le fichier .sha256 quand le digest manque', async () => {
    n.shaTexte = `${H}  Kiva-v0.1.99.apk\n`;
    const r = await telechargerEtInstaller({ ...info, sha256: null, shaUrl: 'https://github.com/pauldjeuda/KIV/releases/download/v0.1.99/Kiva-v0.1.99.apk.sha256' }, () => {});
    expect(r.ok).toBe(true); expect(n.appels).toContain('installer');
  });
  test('aucune somme connue : refus, jamais d’installation à l’aveugle', async () => {
    const r = await telechargerEtInstaller({ ...info, sha256: null, shaUrl: null }, () => {});
    expect(r.ok).toBe(false); expect(n.appels).not.toContain('installer');
  });
  test('fichier .sha256 illisible : refus', async () => {
    n.shaTexte = 'rien de valable';
    const r = await telechargerEtInstaller({ ...info, sha256: null, shaUrl: 'https://github.com/pauldjeuda/KIV/releases/download/v0.1.99/x.sha256' }, () => {});
    expect(r.ok).toBe(false); expect(n.appels).not.toContain('installer');
  });
  test('téléchargement interrompu : message clair, aucun fichier gardé', async () => {
    n.echecTelechargement = true;
    const r = await telechargerEtInstaller(info, () => {});
    expect(r).toMatchObject({ ok: false, etape: 'telechargement' });
    expect(n.appels).not.toContain('installer');
  });
});
