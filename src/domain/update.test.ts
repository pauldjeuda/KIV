import { describe, expect, it } from 'vitest';
import { enMo, lireRelease, lireSha, memeSha, plusRecente } from './update';

const H = 'a'.repeat(64);
const base = 'https://github.com/pauldjeuda/KIV/releases/download/v0.1.31/';
const rel = (over: Record<string, unknown> = {}) => ({ tag_name: 'v0.1.31', draft: false, prerelease: false, assets: [
  { name: 'Kiva-v0.1.31.apk', browser_download_url: base + 'Kiva-v0.1.31.apk', size: 6291456, digest: `sha256:${H}` },
  { name: 'Kiva-v0.1.31.apk.sha256', browser_download_url: base + 'Kiva-v0.1.31.apk.sha256', size: 90 }], ...over });

describe('mise à jour automatique', () => {
  it('lit une release correcte', () => expect(lireRelease(rel())).toMatchObject({ versionCode: 31, version: '0.1.31', sha256: H, taille: 6291456, apkUrl: base + 'Kiva-v0.1.31.apk' }));
  it('sans digest : utilise le fichier .sha256', () => {
    const r = rel(); (r.assets[0] as { digest?: string }).digest = undefined;
    expect(lireRelease(r)).toMatchObject({ sha256: null, shaUrl: base + 'Kiva-v0.1.31.apk.sha256' });
  });
  it('refuse : pas de somme de contrôle du tout', () => { const r = rel({ assets: [rel().assets[0]] }); (r.assets[0] as { digest?: string }).digest = undefined; expect(lireRelease(r)).toBeNull(); });
  it('refuse : brouillon, préversion, étiquette bizarre, fichier absent', () => {
    expect(lireRelease(rel({ draft: true }))).toBeNull();
    expect(lireRelease(rel({ prerelease: true }))).toBeNull();
    expect(lireRelease(rel({ tag_name: 'v9.9.9' }))).toBeNull();
    expect(lireRelease(rel({ assets: [] }))).toBeNull();
    expect(lireRelease(null)).toBeNull();
  });
  it('refuse un lien qui ne vient pas du dépôt', () => {
    const r = rel(); (r.assets[0] as { browser_download_url: string }).browser_download_url = 'https://evil.test/Kiva-v0.1.31.apk';
    expect(lireRelease(r)).toBeNull();
    const r2 = rel(); (r2.assets[0] as { browser_download_url: string }).browser_download_url = 'https://github.com/autre/depot/releases/download/v0.1.31/Kiva-v0.1.31.apk';
    expect(lireRelease(r2)).toBeNull();
  });
  it('compare avec la version installée', () => {
    const i = lireRelease(rel());
    expect(plusRecente(i, 30)).toBe(true); expect(plusRecente(i, 31)).toBe(false); expect(plusRecente(i, 32)).toBe(false);
    expect(plusRecente(null, 1)).toBe(false); expect(plusRecente(i, NaN)).toBe(false);
  });
  it('fichier .sha256', () => { expect(lireSha(`${H}  Kiva-v0.1.31.apk\n`)).toBe(H); expect(lireSha('pas un hash')).toBeNull(); expect(lireSha('')).toBeNull(); });
  it('vérification de la somme', () => {
    expect(memeSha(H, H.toUpperCase())).toBe(true); expect(memeSha(H, 'b'.repeat(64))).toBe(false); expect(memeSha(null, H)).toBe(false); expect(memeSha('court', 'court')).toBe(false);
  });
  it('taille lisible', () => { expect(enMo(6291456)).toBe('6,0 Mo'); expect(enMo(0)).toBe(''); });
});
