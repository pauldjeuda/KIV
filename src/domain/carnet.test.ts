import { describe, expect, it } from 'vitest';
import { CALENDRIER, dateGroupe, lireNombre, prochain, rappelsVaccins, statutGroupe } from './carnet';

const N = '2026-01-10';
describe('carnet : calendrier', () => {
  it('dates prévues', () => {
    expect(dateGroupe(N, CALENDRIER[0])).toBe('2026-01-10');
    expect(dateGroupe(N, CALENDRIER[1])).toBe('2026-02-21'); // +6 semaines
    expect(dateGroupe(N, CALENDRIER.find((g) => g.id === 'm9')!)).toBe('2026-10-10'); // +9 mois
  });
  it('ids de vaccins uniques', () => { const ids = CALENDRIER.flatMap((g) => g.vaccins.map((v) => v.id)); expect(new Set(ids).size).toBe(ids.length); });
  it('statuts', () => {
    const g = CALENDRIER[1];
    expect(statutGroupe(N, g, {}, '2026-02-01')).toBe('avenir');
    expect(statutGroupe(N, g, {}, '2026-02-21')).toBe('a-faire');
    expect(statutGroupe(N, g, {}, '2026-03-20')).toBe('a-rattraper');
    expect(statutGroupe(N, g, { penta1: '2026-02-21' }, '2026-02-10')).toBe('partiel');
    expect(statutGroupe(N, g, { penta1: 'x', pcv1: 'x', vpo1: 'x', rota1: 'x' }, '2026-03-20')).toBe('fait');
  });
  it('prochain vaccin', () => {
    expect(prochain(N, {}, '2026-01-12')?.groupe.id).toBe('naissance');
    expect(prochain(N, { bcg: 'x', vpo0: 'x' }, '2026-01-12')?.groupe.id).toBe('s6');
    const tout = Object.fromEntries(CALENDRIER.flatMap((g) => g.vaccins.map((v) => [v.id, 'x'])));
    expect(prochain(N, tout, '2027-01-01')).toBeNull();
  });
  it('rappels : 2 jours avant, seulement à venir et non faits', () => {
    const r = rappelsVaccins(N, { bcg: 'x', vpo0: 'x' }, '2026-01-12');
    expect(r[0]).toEqual({ id: 11, at: '2026-02-19T09:00' });
    expect(r.every((x) => x.id >= 10 && x.id <= 19)).toBe(true);
    expect(rappelsVaccins(null, {}, '2026-01-01')).toEqual([]);
  });
  it('calendrier du PEV : paludisme à 6, 7, 9 et 24 mois, 2e rougeole-rubéole à 15 mois, 2e polio injectable', () => {
    const m = (id: string) => CALENDRIER.find((g) => g.vaccins.some((v) => v.id === id))!.mois;
    expect(['vap1', 'vap2', 'vap3', 'vap4', 'rr2', 'vpi2'].map(m)).toEqual([6, 7, 9, 24, 15, 9]);
    expect(CALENDRIER.length).toBeLessThanOrEqual(10); // un numéro de rappel par groupe
  });
  it('une dose proposée selon le district n’est jamais « à rattraper »', () => {
    const m6 = CALENDRIER.find((g) => g.id === 'm6')!, m9 = CALENDRIER.find((g) => g.id === 'm9')!;
    expect(statutGroupe(N, m6, {}, '2026-07-12')).toBe('a-faire'); expect(statutGroupe(N, m6, {}, '2026-09-01')).toBe('selon');
    expect(statutGroupe(N, m9, { rr1: 'x', fj: 'x', vpi2: 'x' }, '2026-12-01')).toBe('selon'); expect(statutGroupe(N, m9, { rr1: 'x' }, '2026-12-01')).toBe('a-rattraper');
    const base = Object.fromEntries(CALENDRIER.slice(0, 4).flatMap((g) => g.vaccins.map((v) => [v.id, 'x'])));
    expect(prochain(N, base, '2026-09-01')?.groupe.id).toBe('m9');
  });
  it('règle produit : pas de SAMU ni de 119', () => { expect(JSON.stringify(CALENDRIER)).not.toMatch(/SAMU|119/); });
});
describe('carnet : mesures', () => {
  it('nombres lus avec virgule, bornés', () => {
    expect(lireNombre('3,45', 0.5, 30)).toBe(3.45); expect(lireNombre('60', 30, 130)).toBe(60);
    expect(lireNombre('abc', 0.5, 30)).toBeNull(); expect(lireNombre('0,1', 0.5, 30)).toBeNull(); expect(lireNombre('500', 30, 130)).toBeNull();
  });
});
