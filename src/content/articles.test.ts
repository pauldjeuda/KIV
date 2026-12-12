import { describe, it, expect } from 'vitest';
import { ARTICLES, chercher, CATEGORIES, NUTRITION } from './articles';
describe('articles', () => {
  it('chaque catégorie a au moins un article', () => { for (const c of CATEGORIES) expect(ARTICLES.some((a) => a.cat === c)).toBe(true); });
  it('recherche sans accent ni majuscule', () => { expect(chercher('OVULATION', null, false).map((a) => a.id)).toContain('cycle'); expect(chercher('menage', null, false)).toEqual([]); expect(chercher('hygiene', null, false)[0].id).toBe('hygiene'); });
  it('filtre par catégorie', () => { expect(chercher('', 'Nutrition', false).every((a) => a.cat === 'Nutrition')).toBe(true); });
  it('contenus bébé cachés après une perte', () => { expect(chercher('', null, true).some((a) => a.cat === 'Bébé' || a.cat === 'Grossesse')).toBe(false); });
  it('jamais de SAMU ni de 119', () => { const t = JSON.stringify([ARTICLES, NUTRITION]); expect(t).not.toMatch(/SAMU|119/); });
  it('listes de nutrition', () => { expect(NUTRITION.Calcium).toHaveLength(4); });
});
