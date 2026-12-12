import { describe, it, expect } from 'vitest';
import { dayOfLife, summary, ago, fmtDuration, moralAlert, lastOf } from './baby';

describe('après la naissance', () => {
  it('jour de vie', () => { expect(dayOfLife('2026-03-01', '2026-03-01')).toBe(1); expect(dayOfLife('2026-03-01', '2026-03-10')).toBe(10); });
  it('résumé du jour', () => {
    const s = summary([{ id: 1, kind: 'tetee', at: '2026-03-10T08:00' }, { id: 2, kind: 'tetee', at: '2026-03-09T23:00' }, { id: 3, kind: 'couche', at: '2026-03-10T09:00' }, { id: 4, kind: 'sommeil', at: '2026-03-10T10:00', min: 130 }], '2026-03-10');
    expect(s).toEqual({ tetees: 1, couches: 1, sommeilMin: 130 });
  });
  it('il y a…', () => {
    expect(ago('2026-03-10T09:50', '2026-03-10T10:00')).toBe('il y a 10 min');
    expect(ago('2026-03-10T08:00', '2026-03-10T10:00')).toBe('il y a 2 h');
    expect(ago('2026-03-09T23:00', '2026-03-10T10:00')).toBe('il y a 11 h');
    expect(ago('2026-03-09T09:00', '2026-03-10T10:00')).toBe('hier');
    expect(ago('2026-03-10T10:00', '2026-03-10T10:00')).toBe('à l’instant');
  });
  it('durées', () => { expect(fmtDuration(130)).toBe('2 h 10'); expect(fmtDuration(120)).toBe('2 h'); expect(fmtDuration(15)).toBe('15 min'); });
  it('dernier élément', () => expect(lastOf([{ id: 1, kind: 'tetee', at: '2026-03-10T08:00' }, { id: 2, kind: 'tetee', at: '2026-03-10T11:00' }], 'tetee')?.id).toBe(2));
  it('alerte moral : 3 réponses tristes ou inquiètes de suite', () => {
    const m = (date: string, mood: 'triste' | 'inquiete' | 'sereine') => ({ date, mood });
    expect(moralAlert([m('2026-03-08', 'triste'), m('2026-03-09', 'inquiete')], '2026-03-10')).toBe(false);
    expect(moralAlert([m('2026-03-08', 'triste'), m('2026-03-09', 'inquiete'), m('2026-03-10', 'triste')], '2026-03-10')).toBe(true);
    expect(moralAlert([m('2026-03-07', 'triste'), m('2026-03-08', 'sereine'), m('2026-03-09', 'triste'), m('2026-03-10', 'triste')], '2026-03-10')).toBe(false);
    expect(moralAlert([m('2026-02-01', 'triste'), m('2026-02-02', 'triste'), m('2026-02-03', 'triste')], '2026-03-10')).toBe(false);
  });
});
