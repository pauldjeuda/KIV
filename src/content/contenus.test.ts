import { describe, expect, it } from 'vitest';
import { ARTICLES, CATEGORIES, chercher } from './articles';
import { CONSEILS } from './conseils';
import { conseilsDe } from './semaines';
import { SIGNES, signesDe } from './signes';

const tout = JSON.stringify([ARTICLES, CONSEILS, SIGNES]);

describe('contenus : quantité', () => {
  it('au moins 30 articles, 30 conseils et 30 signes', () => {
    expect(ARTICLES.length).toBeGreaterThanOrEqual(30);
    expect(CONSEILS.length).toBeGreaterThanOrEqual(30);
    expect(Object.values(SIGNES).flat().length).toBeGreaterThanOrEqual(30);
  });
  it('chaque catégorie a plusieurs articles', () => { for (const c of CATEGORIES) expect(ARTICLES.filter((a) => a.cat === c).length).toBeGreaterThanOrEqual(3); });
});

describe('contenus : qualité', () => {
  it('articles : id uniques, textes remplis, pas de doublon de titre', () => {
    expect(new Set(ARTICLES.map((a) => a.id)).size).toBe(ARTICLES.length);
    expect(new Set(ARTICLES.map((a) => a.titre)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) { expect(a.intro.length).toBeGreaterThan(30); expect(a.sections.length).toBeGreaterThan(0); for (const s of a.sections) { expect(s.h.length).toBeGreaterThan(2); expect(s.p.length).toBeGreaterThan(30); } }
  });
  it('règle produit : jamais de SAMU ni de 119 ; 118, 117 et 113 seulement', () => {
    expect(tout).not.toMatch(/SAMU|\b119\b/);
    for (const n of tout.match(/\b11\d\b/g) ?? []) expect(['117', '118', '113']).toContain(n);
  });
  it('aucun diagnostic : pas de formule « vous avez » suivie d’une maladie', () => { expect(tout).not.toMatch(/vous avez (un|une) (paludisme|pré-éclampsie|cancer|infection)/i); });
  it('apostrophes typographiques seulement (pas de « n’n’ » ni d’espace avant le point)', () => { expect(tout).not.toMatch(/n’n’| \./); });
  it('en mode perte, aucun article sur le bébé ni la grossesse, et aucun signe du bébé', () => {
    for (const a of chercher('', null, true)) expect(['Bébé', 'Grossesse']).not.toContain(a.cat);
    for (const o of ['enceinte', 'apres', 'autre'] as const) expect(signesDe(o, true).some((s) => s.bebe)).toBe(false);
  });
});

describe('conseils par semaine', () => {
  it('trois conseils par semaine, et pas les mêmes d’une semaine à l’autre', () => {
    const vus = new Set<string>();
    for (let w = 4; w <= 42; w++) { const c = conseilsDe(w); expect(c).toHaveLength(3); expect(new Set(c.map((x) => x[0])).size).toBe(3); c.forEach((x) => vus.add(x[0])); expect(conseilsDe(w)[0][1].length).toBeGreaterThan(5); }
    expect(vus.size).toBeGreaterThanOrEqual(30);
    expect(conseilsDe(10).map((x) => x[0]).join()).not.toBe(conseilsDe(11).map((x) => x[0]).join());
  });
  it('chaque conseil vaut pour au moins une semaine', () => { for (const c of CONSEILS) { expect(c.de).toBeLessThanOrEqual(c.a); expect(c.plus.length).toBeGreaterThan(40); } });
});

describe('signes', () => {
  it('des signes urgents et « dans la journée » dans chaque onglet', () => { for (const o of ['enceinte', 'apres', 'autre'] as const) { expect(SIGNES[o].some((s) => s.n === 'urgent')).toBe(true); expect(SIGNES[o].some((s) => s.n === 'jour')).toBe(true); } });
  it('les urgents viennent en premier (le premier signe de chaque onglet met l’appel en avant)', () => { for (const o of ['enceinte', 'apres', 'autre'] as const) expect(SIGNES[o][0].n).toBe('urgent'); });
});
