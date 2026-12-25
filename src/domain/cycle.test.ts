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
  it('garde les cycles longs (jusqu’à 120 jours), pas au-delà', () => {
    expect(analyse(chain('2025-01-01', [75, 80, 70]), '2025-09-01').cycles).toEqual([75, 80, 70]);
    expect(analyse(chain('2025-01-01', [28, 150, 28]), '2025-09-01').cycles).toEqual([28, 28]);
  });
  it('ovulation et fertilité après 3 cycles réguliers', () => {
    const s = chain('2026-01-01', [28, 28, 28]); // dernier début 2026-03-26
    const a = analyse(s, '2026-04-05');
    expect(a.reliable).toBe(true);
    expect(a.nextStart).toBe('2026-04-23');
    expect(a.ovulation).toBe('2026-04-09');
    expect(a.fertile).toEqual(['2026-04-02', '2026-04-12']); // 11 jours : la date d'ovulation n'est jamais certaine
    expect(a.fenetre).toEqual(['2026-04-21', '2026-04-25']);
    expect(dayKind(a, '2026-04-09', new Set(), '2026-04-05')).toBe('ovulation');
    expect(dayKind(a, '2026-04-06', new Set(), '2026-04-05')).toBe('fertile');
  });
  it('seulement 2 cycles : pas d\'ovulation', () => {
    const a = analyse(chain('2026-01-01', [28, 28]), '2026-03-10');
    expect(a.ovulation).toBeNull(); expect(a.fertile).toBeNull();
  });
  it('variation de plus de 10 jours : fenêtre large, aucune fertilité', () => {
    const a = analyse(chain('2026-01-01', [21, 45, 33]), '2026-04-15');
    expect(a.reliable).toBe(false); expect(a.ovulation).toBeNull(); expect(a.fertile).toBeNull();
    expect(a.fenetre).toEqual([plus(a.lastStart!, 21), plus(a.lastStart!, 45)]);
  });
  it('variation de 7 jours : toujours une date', () => {
    expect(analyse(chain('2026-01-01', [25, 32, 28]), '2026-04-01').reliable).toBe(true);
  });
  it('retard : compté après la fin de la fenêtre, conseil après 7 jours', () => {
    const base = chain('2026-01-01', [28, 28]); // dernier 2026-02-26, attendues du 24 au 28 mars
    expect(analyse(base, '2026-03-28')).toMatchObject({ delayDays: 0, etat: 'attendues' });
    expect(analyse(base, '2026-03-29').delayDays).toBe(1);
    expect(analyse(base, '2026-04-04').consultAdvice).toBe(false);
    const late = analyse(base, '2026-04-05');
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
    expect(dayKind(a, '2026-06-13', new Set(), T)).toBe('prevues'); expect(dayKind(a, '2026-06-27', new Set(), T)).toBe('prevues');
    expect(dayKind(a, '2026-06-12', new Set(), T)).toBeNull(); expect(dayKind(a, '2026-06-28', new Set(), T)).toBeNull();
  });
});
