import { describe, it, expect } from 'vitest';
import { planReminders, flagsOf, KEYS } from './reminders';
import { analyse } from './cycle';

const an = analyse(['2026-01-01', '2026-01-29', '2026-02-26'], '2026-03-10'); // prochain 2026-03-26
const none = { regles: false, humeur: false, eau: false };
describe('rappels', () => {
  it('rien de choisi : rien de programmé', () => expect(planReminders(none, an, '2026-03-10', '10:00')).toEqual([]));
  it('règles : 2 jours avant, 9 h, texte discret', () => {
    const p = planReminders({ ...none, regles: true }, an, '2026-03-10', '10:00');
    expect(p).toHaveLength(1); expect(p[0].at).toBe('2026-03-24T09:00'); expect(p[0].body).not.toMatch(/règles|cycle|menstru/i);
  });
  it('règles : pas de rappel passé ni en cas de retard', () => {
    expect(planReminders({ ...none, regles: true }, an, '2026-03-24', '10:00')).toEqual([]);
    expect(planReminders({ ...none, regles: true }, an, '2026-03-24', '08:00')).toHaveLength(1);
    expect(planReminders({ ...none, regles: true }, analyse(['2026-01-01', '2026-01-29', '2026-02-26'], '2026-04-05'), '2026-04-05', '08:00')).toEqual([]);
  });
  it('règles : sans règle notée, rien', () => expect(planReminders({ ...none, regles: true }, analyse([], '2026-03-10'), '2026-03-10', '08:00')).toEqual([]));
  it('humeur chaque soir, eau trois fois par jour', () => {
    const p = planReminders({ ...none, humeur: true, eau: true }, an, '2026-03-10', '10:00');
    expect(p.filter((x) => x.daily).map((x) => x.daily!.hour)).toEqual([20, 9, 13, 17]);
    expect(new Set(p.map((x) => x.id)).size).toBe(p.length);
  });
  it('choix lus depuis les réglages', () => expect(flagsOf({ [KEYS.eau]: true })).toEqual({ regles: false, humeur: false, eau: true }));
});
