import { describe, it, expect } from 'vitest';
import { semaine } from './semaines';
describe('contenu par semaine', () => {
  it('existe pour chaque semaine de 4 à 42', () => {
    for (let sa = 4; sa <= 42; sa++) { const s = semaine(sa); expect(s.sa).toBe(sa); expect(s.bebe.length).toBeGreaterThan(5); expect(s.taille).toBeTruthy(); expect(s.corps).toHaveLength(3); expect(s.corps[0]).toHaveLength(2); }
  });
  it('bornes et valeurs', () => { expect(semaine(1).sa).toBe(4); expect(semaine(60).sa).toBe(42); expect(semaine(22).taille).toBe('27,8 cm'); expect(semaine(22).comme).toBe('une banane plantain'); });
  it('la taille augmente avec les semaines', () => { expect(parseFloat(semaine(30).taille)).toBeGreaterThan(parseFloat(semaine(20).taille)); });
});
