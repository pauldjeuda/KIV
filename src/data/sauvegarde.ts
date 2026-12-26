import { Capacitor } from '@capacitor/core';
import { FirebaseFirestore } from '@capacitor-firebase/firestore';
import { comptesInclus, COMPTES_IPHONE } from './plateforme';
import { messageErreur } from '../domain/auth';
import { chiffrer, dechiffrer, type Paquet } from '../domain/cryptoBackup';
import { buildBackup, readBackup, tropGros, type Restauration } from '../domain/backup';
import { enLigne } from './reseau';
import { getState } from './store';
import type { Resultat } from './auth';

/**
 * Sauvegarde chiffrée dans Firestore : users/<identifiant>/backup/latest.
 * Le chiffrement se fait ici, sur le téléphone ; le serveur ne reçoit qu'un bloc illisible et la date.
 */
function fs() { // jamais async ni attendu : voir auth.ts
  if (!Capacitor.isNativePlatform()) throw Object.assign(new Error('unsupported'), { code: 'unsupported' });
  if (!comptesInclus()) throw Object.assign(new Error(COMPTES_IPHONE), { code: 'iphone' });
  return FirebaseFirestore;
}
const ref = (uid: string) => `users/${uid}/backup/latest`;
/** Sans réseau, Firestore attend pour toujours et enverrait plus tard : on vérifie d'abord, puis on n'attend jamais plus de 40 secondes. */
async function run<T>(f: () => Promise<T>, ms = 40_000): Promise<Resultat<T>> {
  let t: ReturnType<typeof setTimeout> | undefined;
  try {
    if (Capacitor.isNativePlatform() && !(await enLigne())) throw Object.assign(new Error('network'), { code: 'network-request-failed' });
    return { ok: true, valeur: await Promise.race([f(), new Promise<never>((_, non) => { t = setTimeout(() => non(Object.assign(new Error('timeout'), { code: 'timeout' })), ms); })]) };
  } catch (e) {
    if ((e as { code?: string })?.code === 'unsupported') return { ok: false, message: 'La sauvegarde ne marche que sur le téléphone.', annule: false };
    if ((e as { code?: string })?.code === 'iphone') return { ok: false, message: COMPTES_IPHONE, annule: false };
    if ((e as { code?: string })?.code === 'taille') return { ok: false, message: 'Vos données sont trop volumineuses pour la sauvegarde.', annule: false };
    const m = messageErreur(e); return { ok: false, message: m.texte, annule: m.annule };
  } finally { clearTimeout(t); }
}
const uidOu = () => { const c = getState().compte; if (!c) throw Object.assign(new Error('Connectez-vous à un compte'), { code: 'auth/no-user' }); return c.uid; };

export const sauvegarder = (mdp: string) => run(async () => {
  const uid = uidOu(); const { entries, ...etat } = getState();
  const paquet = await chiffrer(buildBackup(entries, etat as Record<string, unknown>, new Date().toISOString()), mdp);
  if (tropGros(paquet)) throw Object.assign(new Error('taille'), { code: 'taille' });
  const le = new Date().toISOString();
  await fs().setDocument({ reference: ref(uid), data: { ...paquet, le } });
  return le;
});

export type Lecture = { restauration: Restauration } | { mauvaisMotDePasse: true } | { aucune: true };
export const lire = (mdp: string) => run<Lecture>(async () => {
  const uid = uidOu();
  const { snapshot } = await fs().getDocument<Paquet & { le: string }>({ reference: ref(uid) });
  if (!snapshot.data) return { aucune: true };
  const clair = await dechiffrer(snapshot.data, mdp);
  const r = clair ? readBackup(clair) : null;
  return r ? { restauration: r } : { mauvaisMotDePasse: true };
});

/** Supprime la copie en ligne. « Déjà absente » n'est pas une erreur. */
export const supprimerCopie = (uid?: string, ms?: number) => run(async () => {
  const id = uid ?? uidOu();
  try { await fs().deleteDocument({ reference: ref(id) }); } catch (e) { if (!/not[-_ ]found/i.test(String((e as Error)?.message ?? e))) throw e; }
}, ms);
