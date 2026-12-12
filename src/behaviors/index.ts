import type { Behavior } from './dom';
import { lancement } from './lancement';
import { saisie } from './saisie';
import { calendrier } from './calendrier';
import { accueil } from './accueil';
import { analyses } from './analyses';
import { grossesse } from './grossesse';
import { naissance } from './naissance';
import { Proche } from './proche';
import { explorer } from './explorer';
import { autres, logoDemo } from './autres';
import { getState } from '../data/store';
import * as anim from './anim';

const both = (...bs: Behavior[]): Behavior => (root, ctx) => {
  const offs = bs.map((b) => b(root, ctx));
  return () => offs.forEach((o) => o?.());
};

const enreg = saisie.Enregistre;
export const BEHAVIORS: Record<string, Behavior> = {
  ...lancement, ...saisie, ...calendrier, ...analyses, ...grossesse, ...naissance, ...explorer, Proche, ...autres,
  Splash: anim.Splash, Bebe: both(anim.Bebe, grossesse.BebeContenu),
  Objectif: (root, ctx) => (getState().onboarded ? autres.Objectif2 : lancement.Objectif)(root, ctx),
  Enregistre: both(enreg, anim.Enregistre),
  Accueil: both(accueil.Accueil, logoDemo),
  Grossesse8: both(grossesse.Grossesse8, logoDemo), Grossesse22: both(grossesse.Grossesse22, logoDemo), Grossesse36: both(grossesse.Grossesse36, logoDemo), PostAccueil: both(naissance.PostAccueil, logoDemo),
};
