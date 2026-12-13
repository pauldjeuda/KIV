import type { MajInfo } from '../domain/update';
/** Mémoire de la session : mise à jour proposée, et écran « hors connexion » déjà montré. */
export const etat = { maj: null as MajInfo | null, majRefusee: false, horsLigneMontre: false };
