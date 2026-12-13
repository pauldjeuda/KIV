import { describe, expect, it } from 'vitest';
import { lireVersion, plusRecente } from './update';

const doc = (code: string, url: string) => ({ fields: { versionCode: { integerValue: code }, url: { stringValue: url } } });
describe('mise à jour', () => {
  it('lit un document correct', () => expect(lireVersion(doc('30', 'https://github.com/x/releases'))).toEqual({ versionCode: 30, url: 'https://github.com/x/releases' }));
  it('refuse un document incomplet ou dangereux', () => {
    expect(lireVersion(null)).toBeNull();
    expect(lireVersion({})).toBeNull();
    expect(lireVersion(doc('abc', 'https://a.cm'))).toBeNull();
    expect(lireVersion(doc('0', 'https://a.cm'))).toBeNull();
    expect(lireVersion(doc('30', 'http://a.cm'))).toBeNull();
    expect(lireVersion(doc('30', 'javascript:alert(1)'))).toBeNull();
  });
  it('compare avec la version installée', () => {
    const i = { versionCode: 30, url: 'https://a.cm' };
    expect(plusRecente(i, 29)).toBe(true);
    expect(plusRecente(i, 30)).toBe(false);
    expect(plusRecente(i, 31)).toBe(false);
    expect(plusRecente(null, 1)).toBe(false);
    expect(plusRecente(i, NaN)).toBe(false);
  });
});
