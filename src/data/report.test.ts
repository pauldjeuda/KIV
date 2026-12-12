import { describe, it, expect } from 'vitest';
import { makePdf } from './report';
import { analyse } from '../domain/cycle';

describe('PDF', () => {
  it('produit un vrai fichier PDF', async () => {
    const buf = await makePdf({ today: '2026-03-10', analysis: analyse(['2026-01-01', '2026-01-29'], '2026-03-10'), periods: [], symptoms: [{ date: '2026-02-01', detail: 'Crampes' }], moods: [], pregnancyWeek: null });
    expect(new TextDecoder().decode(new Uint8Array(buf).slice(0, 5))).toBe('%PDF-');
    expect(buf.byteLength).toBeGreaterThan(1000);
  });
});
