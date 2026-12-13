import { estAnglais } from './lang';
import { traduire } from './traduire';

/** Pour les textes fabriqués en dehors des écrans (notifications, PDF, SMS) : traduit en anglais, sinon ne change rien. */
export const tr = (fr: string): string => (estAnglais ? traduire(fr) ?? fr : fr);
