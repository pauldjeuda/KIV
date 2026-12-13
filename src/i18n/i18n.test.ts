import { describe, expect, it } from 'vitest';
import { traduire } from './traduire';
import { ARTICLES, NUTRITION } from '../content/articles';
import { CONSEILS } from '../content/conseils';
import { SIGNES } from '../content/signes';
import { semaine } from '../content/semaines';
import { CALENDRIER } from '../domain/carnet';

const manquants = (liste: (string | undefined)[]) => [...new Set(liste.filter((t): t is string => !!t && t.trim().length > 2 && !/^[\d\s.,:–—%×+−]+$/.test(t)).filter((t) => traduire(t) === null))];

describe('traduction anglaise : le contenu est entièrement traduit', () => {
  it('articles', () => {
    const t: string[] = [];
    for (const a of ARTICLES) { t.push(a.titre, a.intro); a.sections.forEach((s) => t.push(s.h, s.p)); }
    expect(manquants(t)).toEqual([]);
  });
  it('conseils', () => { expect(manquants(CONSEILS.flatMap((c) => [c.t, c.d, c.plus]))).toEqual([]); });
  it('signes d’alerte', () => { expect(manquants(Object.values(SIGNES).flat().flatMap((s) => [s.t, s.plus]))).toEqual([]); });
  it('listes de nutrition', () => { expect(manquants(Object.values(NUTRITION).flat().flatMap((x) => [x.t, x.s]))).toEqual([]); });
  it('semaines 4 à 42', () => {
    const t: (string | undefined)[] = [];
    for (let w = 4; w <= 42; w++) { const s = semaine(w); t.push(s.bebe, s.titreCarte, s.sousCarte); for (const i of [...s.corps, ...s.conseils, ...s.demander]) t.push(i[0], i[1], i[2]); }
    expect(manquants(t)).toEqual([]);
  });
  it('calendrier de vaccination', () => { expect(manquants(JSON.parse(JSON.stringify(CALENDRIER)).flatMap((g: Record<string, unknown>) => JSON.stringify(g).match(/"[^"]*[a-zé][^"]*"/g)?.map((x) => x.slice(1, -1)) ?? []).filter((x: string) => !/^(?:[a-z]+\d?|s\d+)$/.test(x) || x === 'tuberculose').filter((x: string) => x !== 'BCG'))).toEqual([]); });
});

describe('traduction anglaise : mécanique', () => {
  it('texte exact, modèle avec nombre, plusieurs lignes, espaces conservés', () => {
    expect(traduire('Enregistrer')).toBe('Save');
    expect(traduire('Jour 12 avec votre bébé')).toBe('Day 12 with your baby');
    expect(traduire('  Enregistrer ')).toBe('  Save ');
    expect(traduire('Quitter\nEnregistrer')).toBe('Leave\nSave');
  });
  it('dates : mois et jours en anglais', () => { expect(traduire('5 décembre 2026')).toBe('5 December 2026'); expect(traduire('Mardi 12')).toBe('Tuesday 12'); });
  it('pluriel avec suffixe vide ou s', () => { expect(traduire('Retard estimé : 1 jour')).toBe('Estimated delay: 1 day'); expect(traduire('Retard estimé : 3 jours')).toBe('Estimated delay: 3 days'); });
  it('un texte inconnu reste tel quel (jamais vide)', () => { expect(traduire('Texte qui n’existe pas')).toBeNull(); });
  it('les urgences restent 118, 117, 113 et jamais SAMU ni 119', async () => {
    const { DICT, MOTIFS } = await import('./en');
    const tout = JSON.stringify([DICT, MOTIFS]);
    expect(tout).not.toMatch(/SAMU/i); expect(tout).not.toMatch(/\b119\b/);
  });
});

describe('traduction anglaise : rapport pour le médecin', () => {
  it('toutes les lignes du PDF sont traduites', async () => {
    const { buildReport } = await import('../domain/report');
    const a = { lastStart: '2026-11-01', isDefault: false, cycles: [28, 29, 30], cycleLength: 29, spread: 2, delayDays: 3, missingHint: true } as never;
    const r = buildReport({ today: '2026-12-13', analysis: a, periods: [{ start: '2026-11-01', end: '2026-11-05' }] as never, symptoms: [{ date: '2026-11-02', detail: 'Crampes, Fatigue' }], moods: [{ date: '2026-11-02', detail: 'Calme' }], pregnancyWeek: 8 });
    const lignes = [r.titre, ...r.sections.flatMap((s) => [s.titre, ...s.lignes])];
    const sans = lignes.filter((l) => traduire(l) === null);
    expect(sans).toEqual([]);
    expect(traduire('2 novembre 2026 : Crampes, Fatigue')).toContain('Cramps, Tiredness');
  });
});
