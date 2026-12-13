import { describe, expect, it } from 'vitest';
import { chiffrer, dechiffrer, motDePasseValide } from './cryptoBackup';
import { buildBackup, readBackup, tropGros } from './backup';

import type { Entry } from '../data/db/types';
const E: Entry[] = [{ id: 1, date: '2026-05-01', kind: 'regles', label: 'Règles', detail: 'abondantes' }];
describe('sauvegarde chiffrée', () => {
  it('aller-retour avec le bon mot de passe', async () => {
    const p = await chiffrer('bonjour é', 'motdepasse1');
    expect(p.ct).not.toContain('bonjour');
    expect(await dechiffrer(p, 'motdepasse1')).toBe('bonjour é');
  });
  it('mauvais mot de passe ou copie abîmée : rien', async () => {
    const p = await chiffrer('secret', 'motdepasse1');
    expect(await dechiffrer(p, 'autrechose12')).toBeNull();
    expect(await dechiffrer({ ...p, ct: p.ct.slice(0, -4) + 'AAAA' }, 'motdepasse1')).toBeNull();
    expect(await dechiffrer({ ...p, iter: 5 }, 'motdepasse1')).toBeNull();
  });
  it('deux chiffrements du même texte sont différents (sel et iv aléatoires)', async () => {
    const a = await chiffrer('x', 'motdepasse1'), b = await chiffrer('x', 'motdepasse1');
    expect(a.ct).not.toBe(b.ct); expect(a.salt).not.toBe(b.salt);
  });
  it('mot de passe : 8 caractères minimum', () => { expect(motDePasseValide('1234567')).toBe(false); expect(motDePasseValide('12345678')).toBe(true); });
  it('la sauvegarde exclut code, empreinte, compte', () => {
    const t = buildBackup(E, { prenom: 'Awa', code: true, empreinte: true, compte: { email: 'a@b.cm' }, mode: 'cycle' }, 'now');
    expect(t).not.toContain('a@b.cm'); expect(t).not.toContain('empreinte'); expect(t).not.toContain('"code"');
    expect(readBackup(t)).toMatchObject({ reglages: { prenom: 'Awa', mode: 'cycle' }, entries: E });
  });
  it('relecture : refuse ce qui n’est pas une sauvegarde Kiva, ignore les saisies invalides et les clés inconnues', () => {
    expect(readBackup('pas du json')).toBeNull();
    expect(readBackup('{"application":"Autre"}')).toBeNull();
    const t = JSON.stringify({ application: 'Kiva', v: 1, le: 'x', reglages: { prenom: 'A', code: true, compte: 1 }, saisies: [...E, { id: 'x' }, null] });
    const r = readBackup(t)!;
    expect(r.entries).toHaveLength(1); expect(r.reglages).toEqual({ prenom: 'A' });
  });
  it('taille', () => { expect(tropGros({ ct: 'a'.repeat(10) })).toBe(false); expect(tropGros({ ct: 'a'.repeat(900_001) })).toBe(true); });
});
