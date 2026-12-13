import { Capacitor } from '@capacitor/core';
import { messageErreur } from '../domain/auth';

/**
 * Compte Firebase : connexion native (Google, e-mail). Seuls l'e-mail et le nom du compte sont connus ;
 * aucune donnée de santé n'est envoyée. Dans le navigateur, les comptes n'existent pas.
 */
export type Compte = { uid: string; email: string; nom: string; google: boolean; photo?: string };
export type Resultat<T = void> = { ok: true; valeur: T } | { ok: false; message: string; annule: boolean };

async function plugin() {
  if (!Capacitor.isNativePlatform()) throw Object.assign(new Error('Comptes disponibles sur le téléphone seulement'), { code: 'unsupported' });
  return (await import('@capacitor-firebase/authentication')).FirebaseAuthentication;
}
type U = { uid: string; email?: string | null; displayName?: string | null; photoUrl?: string | null; providerData?: { providerId: string }[] } | null | undefined;
const versCompte = (u: U): Compte | null => (u ? { uid: u.uid, email: u.email ?? '', nom: u.displayName ?? '', google: !!u.providerData?.some((p) => p.providerId === 'google.com'), photo: u.photoUrl ?? undefined } : null);

async function run<T>(f: () => Promise<T>): Promise<Resultat<T>> {
  try { return { ok: true, valeur: await f() }; } catch (e) {
    const m = (e as { code?: string })?.code === 'unsupported' ? { texte: 'Les comptes ne marchent que sur le téléphone. Vous pouvez continuer sans compte.', annule: false } : messageErreur(e);
    return { ok: false, message: m.texte, annule: m.annule };
  }
}

export const connecterGoogle = () => run(async () => { const p = await plugin(); const r = await p.signInWithGoogle(); return versCompte(r.user)!; });
export const connecterEmail = (email: string, mdp: string) => run(async () => { const p = await plugin(); const r = await p.signInWithEmailAndPassword({ email: email.trim(), password: mdp }); return versCompte(r.user)!; });
export const creerCompteEmail = (email: string, mdp: string) => run(async () => { const p = await plugin(); const r = await p.createUserWithEmailAndPassword({ email: email.trim(), password: mdp }); return versCompte(r.user)!; });
export const envoyerReinitialisation = (email: string) => run(async () => { const p = await plugin(); await p.sendPasswordResetEmail({ email: email.trim() }); });
export const deconnecter = () => run(async () => { const p = await plugin(); await p.signOut(); });
export const compteActuel = () => run(async () => versCompte((await (await plugin()).getCurrentUser()).user));

/** Supprime le compte en ligne. `mdp` sert à se réauthentifier pour un compte e-mail ; un compte Google repasse par la fenêtre Google. */
export const supprimerCompteEnLigne = (google: boolean, email: string, mdp: string, avantSuppression?: (uid: string) => Promise<boolean>) => run(async () => {
  const p = await plugin();
  if (google) await p.signInWithGoogle(); else await p.signInWithEmailAndPassword({ email, password: mdp });
  // la copie chiffrée en ligne part avant le compte (les règles exigent d'être connectée pour l'effacer)
  const u = (await p.getCurrentUser()).user;
  if (u && avantSuppression) { const r = await avantSuppression(u.uid); if (!r) throw Object.assign(new Error('network'), { code: 'auth/network-request-failed' }); }
  await p.deleteUser();
});
