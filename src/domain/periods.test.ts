import { describe, it, expect } from 'vitest';
import { periods, type FluxDay } from './periods';
const d = (date: string, flux: FluxDay['flux'] = 'moyen'): FluxDay => ({ date, flux });
describe('periods', () => {
  it('vide', () => expect(periods([])).toEqual([]));
  it('fusionne les jours séparés de 3 jours au plus', () => {
    const p = periods([d('2026-03-01'), d('2026-03-04'), d('2026-03-05')]);
    expect(p).toHaveLength(1);
    expect(p[0].start).toBe('2026-03-01');
    expect(p[0].end).toBe('2026-03-05');
  });
  it('sépare au-delà de 3 jours', () => {
    expect(periods([d('2026-03-01'), d('2026-03-06')])).toHaveLength(2);
  });
  it('des traces seules ne commencent pas une période', () => {
    expect(periods([d('2026-03-01', 'traces')])).toEqual([]);
  });
  it('le début est le premier jour hors traces', () => {
    const p = periods([d('2026-03-01', 'traces'), d('2026-03-02'), d('2026-03-03')]);
    expect(p[0].start).toBe('2026-03-02');
  });
  it('doublons et ordre inversé', () => {
    const p = periods([d('2026-03-02'), d('2026-03-01'), d('2026-03-02', 'abondant')]);
    expect(p).toHaveLength(1);
    expect(p[0].start).toBe('2026-03-01');
  });
});
