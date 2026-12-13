import { describe, expect, it } from 'vitest';
import { emailValide, messageErreur, prenomDepuisNom, verifierConnexion, verifierInscription } from './auth';

describe('compte : règles', () => {
  it('e-mail', () => { expect(emailValide('a@b.cm')).toBe(true); expect(emailValide(' a@b.cm ')).toBe(true); expect(emailValide('a@b')).toBe(false); expect(emailValide('6 12 34')).toBe(false); });
  it('inscription', () => {
    expect(verifierInscription('x', 'longmotdepasse', 'longmotdepasse')).toMatch(/e-mail/);
    expect(verifierInscription('a@b.cm', 'court', 'court')).toMatch(/8 caractères/);
    expect(verifierInscription('a@b.cm', 'longmotdepasse', 'autre')).toMatch(/pas les mêmes/);
    expect(verifierInscription('a@b.cm', 'longmotdepasse', 'longmotdepasse')).toBeNull();
  });
  it('connexion', () => { expect(verifierConnexion('a@b.cm', '')).toMatch(/mot de passe/); expect(verifierConnexion('a@b.cm', 'x')).toBeNull(); });
  it('erreurs Firebase en phrases simples', () => {
    expect(messageErreur({ code: 'auth/invalid-credential' }).texte).toMatch(/incorrect/);
    expect(messageErreur({ code: 'auth/email-already-in-use' }).texte).toMatch(/existe déjà/);
    expect(messageErreur({ code: 'auth/network-request-failed' }).texte).toMatch(/sans compte/);
    expect(messageErreur({ message: 'The user canceled the sign-in flow.' }).annule).toBe(true);
    expect(messageErreur(new Error('boom')).texte).toMatch(/Réessayez/);
  });
  it('prénom depuis le compte', () => { expect(prenomDepuisNom('Awa Mbarga')).toBe('Awa'); expect(prenomDepuisNom(null)).toBe(''); });
});

describe('messages de connexion supplémentaires', () => {
  it('mode non activé dans Firebase', () => expect(messageErreur({ code: 'auth/operation-not-allowed' }).texte).toMatch(/pas encore activé/));
  it('clé, empreinte ou configuration', () => {
    expect(messageErreur({ message: '10: Developer error' }).texte).toMatch(/refusée/);
    expect(messageErreur({ code: 'auth/configuration-not-found' }).texte).toMatch(/pas encore configuré/);
  });
  it('aucun compte Google sur le téléphone', () => expect(messageErreur({ message: 'No credentials available' }).texte).toMatch(/Aucun compte Google/));
  it('délai dépassé', () => expect(messageErreur({ code: 'timeout' }).texte).toMatch(/Pas de réponse/));
  it('erreur inconnue : le code technique est montré pour qu’on puisse la diagnostiquer', () => expect(messageErreur({ code: 'auth/bizarre' }).texte).toContain('(auth/bizarre)'));
});
