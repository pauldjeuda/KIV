import { describe, it, expect } from 'vitest';
import { pregnancy, dueFromLmp, lmpFromDue, validLmp, validDue, monthYear } from './pregnancy';

describe('grossesse', () => {
  it('terme = dernières règles + 280 jours', () => { expect(dueFromLmp('2026-01-01')).toBe('2026-10-08'); expect(lmpFromDue('2026-10-08')).toBe('2026-01-01'); });
  it('semaines révolues et jours', () => {
    const p = pregnancy('2026-01-01', '2026-03-12'); // 70 jours
    expect(p.weeks).toBe(10); expect(p.days).toBe(0); expect(p.trimester).toBe(1); expect(p.remaining).toBe(30);
    const q = pregnancy('2026-01-01', '2026-06-10'); // 160 jours
    expect(q.weeks).toBe(22); expect(q.days).toBe(6); expect(q.trimester).toBe(2); expect(q.remaining).toBe(18);
  });
  it('trimestres aux limites', () => {
    expect(pregnancy('2026-01-01', '2026-04-02').trimester).toBe(1); // 91 j = 13 SA
    expect(pregnancy('2026-01-01', '2026-04-09').trimester).toBe(2); // 14 SA
    expect(pregnancy('2026-01-01', '2026-07-16').trimester).toBe(3); // 28 SA
  });
  it('hors de l\'intervalle signalé', () => {
    expect(pregnancy('2026-01-01', '2026-01-10').tresTot).toBe(true);
    expect(pregnancy('2026-01-01', '2026-10-15').termePasse).toBe(true);
    expect(pregnancy('2026-01-01', '2026-10-30').overdue).toBe(true);
    expect(pregnancy('2026-01-01', '2026-06-10')).toMatchObject({ tresTot: false, termePasse: false, overdue: false });
  });
  it('terme dépassé : 0 semaine restante', () => expect(pregnancy('2026-01-01', '2026-10-20').remaining).toBe(0));
  it('validations', () => {
    expect(validLmp('2026-05-01', '2026-04-01')).toBe(false); expect(validLmp('2025-01-01', '2026-04-01')).toBe(false); expect(validLmp('2026-02-01', '2026-04-01')).toBe(true);
    expect(validDue('2026-03-01', '2026-04-01')).toBe(false); expect(validDue('2026-09-01', '2026-04-01')).toBe(true); expect(validDue('2027-09-01', '2026-04-01')).toBe(false);
  });
  it('mois du terme', () => expect(monthYear('2027-04-09')).toBe('avril 2027'));
});
