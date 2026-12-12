import { describe, it, expect } from 'vitest';
import { hashPin, checkPin, delaySeconds, formatWait } from './pin';
import { buildExport } from './exporter';

describe('code', () => {
  it('bon et mauvais code, sel différent à chaque fois', async () => {
    const a = await hashPin('1234', 1000), b = await hashPin('1234', 1000);
    expect(a.hash).not.toBe(b.hash);
    expect(await checkPin('1234', a)).toBe(true);
    expect(await checkPin('1235', a)).toBe(false);
    expect(JSON.stringify(a)).not.toContain('1234');
  });
  it('délais après échecs', () => {
    expect([0, 4, 5, 6, 7, 8, 9, 20].map(delaySeconds)).toEqual([0, 0, 30, 60, 300, 900, 3600, 3600]);
    expect(formatWait(30)).toBe('30 secondes'); expect(formatWait(300)).toBe('5 min');
  });
});
describe('export', () => {
  it('sans le code, avec l\'avertissement', () => {
    const j = JSON.parse(buildExport([{ id: 1, date: '2026-01-01', kind: 'note', label: 'Note', detail: 'x' }], { code: true, pin: 'secret', mode: 'cycle' }, '2026-01-02'));
    expect(j.reglages).toEqual({ mode: 'cycle' }); expect(j.saisies).toHaveLength(1); expect(j.avertissement).toContain('non chiffré');
  });
});
