import { describe, it, expect } from 'vitest';
import { analyse, dayKind, cycleDayOf } from './cycle';
import { plus } from './periods';

const chain = (start: string, lens: number[]) => { const out = [start]; for (const l of lens) out.push(plus(out[out.length - 1], l)); return out; };
const T = '2026-06-01';

describe('moteur de cycle', () => {
  it('sans règle : rien', () => {
    const a = analyse([], T);
    expect(a.lastStart).toBeNull(); expect(a.nextStart).toBeNull(); expect(a.daysUntilNext).toBeNull();
    expect(dayKind(a, T, new Set(), T)).toBeNull();
  });
  it('une seule règle : 28 jours par défaut, signalé, pas d\'ovulation', () => {
    const a = analyse(['2026-05-20'], T);
    expect(a.isDefault).toBe(true); expect(a.cycleLength).toBe(28);
    expect(a.nextStart).toBe('2026-06-17'); expect(a.ovulation).toBeNull(); expect(a.fertile).toBeNull();
  });
  it('médiane des 6 derniers cycles', () => {
    const a = analyse(chain('2025-01-01', [30, 30, 26, 27, 28, 29, 30, 31]), '2026-01-01');
    expect(a.cycles).toEqual([26, 27, 28, 29, 30, 31]); expect(a.cycleLength).toBe(29);
  });
  it('ignore les écarts hors 18–60', () => {
    const a = analyse(chain('2026-01-01', [10, 28, 70, 28]), '2026-06-01');
    expect(a.cycles).toEqual([28, 28]);
  });
  it('ovulation et fertilité après 3 cycles réguliers', () => {
    const s = chain('2026-01-01', [28, 28, 28]); // dernier début 2026-03-26
    const a = analyse(s, '2026-04-05');
    expect(a.reliable).toBe(true);
    expect(a.nextStart).toBe('2026-04-23');
    expect(a.ovulation).toBe('2026-04-09');
    expect(a.fertile).toEqual(['2026-04-04', '2026-04-10']);
    expect(dayKind(a, '2026-04-09', new Set(), '2026-04-05')).toBe('ovulation');
    expect(dayKind(a, '2026-04-06', new Set(), '2026-04-05')).toBe('fertile');
  });
  it('seulement 2 cycles : pas d\'ovulation', () => {
    const a = analyse(chain('2026-01-01', [28, 28]), '2026-03-10');
    expect(a.ovulation).toBeNull(); expect(a.fertile).toBeNull();
  });
  it('variation de 8 jours : fourchette, pas de date', () => {
    const a = analyse(chain('2026-01-01', [24, 32, 28]), '2026-04-01');
    expect(a.spread).toBe(8); expect(a.reliable).toBe(false);
    expect(a.ovulation).toBeNull(); expect(a.ovulationRange).not.toBeNull();
    expect(a.nextRange).not.toBeNull();
  });
  it('variation de 7 jours : toujours une date', () => {
    expect(analyse(chain('2026-01-01', [25, 32, 28]), '2026-04-01').reliable).toBe(true);
  });
  it('retard : jours comptés, conseil après 7 jours', () => {
    const base = chain('2026-01-01', [28, 28]); // dernier 2026-02-26, prochain 03-26
    expect(analyse(base, '2026-03-26').delayDays).toBe(0);
    expect(analyse(base, '2026-04-02').consultAdvice).toBe(false);
    const late = analyse(base, '2026-04-03');
    expect(late.delayDays).toBe(8); expect(late.consultAdvice).toBe(true);
    expect(dayKind(late, '2026-04-10', new Set(), '2026-04-03')).toBeNull();
  });
  it('écart proche du double : question sur les règles manquantes', () => {
    expect(analyse(chain('2026-01-01', [28, 28, 56]), '2026-06-30').missingHint).toBe(true);
    expect(analyse(chain('2026-01-01', [28, 28, 28]), '2026-04-01').missingHint).toBe(false);
  });
  it('jour du cycle', () => {
    const a = analyse(['2026-05-20'], T);
    expect(cycleDayOf(a, '2026-05-20')).toBe(1);
    expect(cycleDayOf(a, T)).toBe(13);
    expect(cycleDayOf(a, '2026-05-01')).toBeNull();
  });
  it('règles prévues : seulement dans le futur', () => {
    const a = analyse(['2026-05-20'], T);
    expect(dayKind(a, '2026-06-17', new Set(), T)).toBe('prevues');
    expect(dayKind(a, '2026-06-22', new Set(), T)).toBeNull();
  });
});
