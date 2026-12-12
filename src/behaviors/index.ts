import type { Behavior } from './dom';
import { lancement } from './lancement';
import { saisie } from './saisie';
import { calendrier } from './calendrier';
import { accueil } from './accueil';
import { autres, logoDemo } from './autres';
import { getState } from '../data/store';

const both = (...bs: Behavior[]): Behavior => (root, ctx) => {
  const offs = bs.map((b) => b(root, ctx));
  return () => offs.forEach((o) => o?.());
};

export const BEHAVIORS: Record<string, Behavior> = {
  ...lancement, ...saisie, ...calendrier, ...autres,
  Objectif: (root, ctx) => (getState().onboarded ? autres.Objectif2 : lancement.Objectif)(root, ctx),
  Accueil: both(accueil.Accueil, logoDemo),
  Grossesse8: logoDemo, Grossesse22: logoDemo, Grossesse36: logoDemo, PostAccueil: logoDemo,
};
