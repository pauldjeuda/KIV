import { estTraduit } from './lang';
import { traduire } from './traduire';

/** Pour les textes fabriqués en dehors des écrans (notifications, PDF, SMS) : traduit dans la langue choisie, sinon ne change rien. */
export const tr = (fr: string): string => (estTraduit ? traduire(fr) ?? fr : fr);
