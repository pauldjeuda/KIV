import { describe, it, expect } from 'vitest';
import { normalizePhone, buildMessage, smsUrl } from './sms';
import { buildReport } from './report';
import { analyse } from './cycle';
import { periods } from './periods';

describe('SMS', () => {
  it('numéros', () => {
    expect(normalizePhone('6 12 34 56 78')).toBe('+237612345678');
    expect(normalizePhone('+237 6 12 34 56 78')).toBe('+237612345678');
    expect(normalizePhone('237612345678')).toBe('+237612345678');
    expect(normalizePhone('12')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
  });
  it('message : position et grossesse seulement si choisis', () => {
    expect(buildMessage('Aide', { enceinte: false })).toBe('Aide');
    expect(buildMessage('Aide', { enceinte: true, position: { lat: 3.848, lon: 11.5021 } })).toBe('Aide Je suis enceinte. Ma position : https://maps.google.com/?q=3.84800,11.50210');
  });
  it('lien sms', () => expect(smsUrl('+237612345678', 'a b')).toBe('sms:+237612345678?body=a%20b'));
});
describe('rapport', () => {
  const days = ['2026-01-01', '2026-01-02', '2026-01-29', '2026-01-30', '2026-02-26'].map((date) => ({ date, flux: 'moyen' as const }));
  it('contenu et prudence', () => {
    const ps = periods(days);
    const r = buildReport({ today: '2026-03-10', analysis: analyse(ps.map((p) => p.start), '2026-03-10'), periods: ps, symptoms: [{ date: '2026-02-20', detail: 'Crampes' }], moods: [], pregnancyWeek: null });
    const txt = JSON.stringify(r);
    expect(txt).toContain('Dernières règles : 26/02/2026'); expect(txt).toContain('Crampes'); expect(txt).toContain('aucun diagnostic'); expect(txt).not.toContain('Grossesse');
  });
  it('sans données', () => {
    const r = buildReport({ today: '2026-03-10', analysis: analyse([], '2026-03-10'), periods: [], symptoms: [], moods: [], pregnancyWeek: 12 });
    expect(JSON.stringify(r)).toContain('Aucune règle notée'); expect(JSON.stringify(r)).toContain('12 semaines');
  });
});
