import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { comptesInclus, COMPTES_IPHONE, surIphone } from './plateforme';
import { messageErreur } from '../domain/auth';

/**
 * Compte Firebase : connexion native (Google, e-mail). Seuls l'e-mail et le nom du compte sont connus ;
 * aucune donnée de santé n'est envoyée. Dans le navigateur, les comptes n'existent pas.
 */
export type Compte = { uid: string; email: string; nom: string; google: boolean; photo?: string; /** compte créé avec le code reçu par e-mail : pas de mot de passe */ code?: boolean };
export type Resultat<T = void> = { ok: true; valeur: T } | { ok: false; message: string; annule: boolean };

/** Dernière étape atteinte : si rien ne répond, le message dit où ça s'est arrêté. */
let etape = 'départ';
/**
 * Le plugin Firebase. IMPORTANT : ne jamais le renvoyer depuis une fonction `async` ni l'attendre avec `await` :
 * un plugin Capacitor répond « oui » à n'importe quel nom de méthode, y compris `then`, et JavaScript attendrait alors
 * sa réponse pour toujours (c'était la cause du blocage de la connexion).
 */
function plugin() {
  etape = 'chargement du service';
  if (!Capacitor.isNativePlatform()) throw Object.assign(new Error('Comptes disponibles sur le téléphone seulement'), { code: 'unsupported' });
  if (!comptesInclus()) throw Object.assign(new Error(COMPTES_IPHONE), { code: 'iphone' });
  etape = 'réponse de Firebase';
  return FirebaseAuthentication;
}
type U = { uid: string; email?: string | null; displayName?: string | null; photoUrl?: string | null; providerData?: { providerId: string }[] } | null | undefined;
const versCompte = (u: U): Compte | null => (u ? { uid: u.uid, email: u.email ?? '', nom: u.displayName ?? '', google: !!u.providerData?.some((p) => p.providerId === 'google.com'), photo: u.photoUrl ?? undefined } : null);

/** Une demande sans réponse ne bloque jamais l'écran : au bout de `ms`, elle est abandonnée avec un message. */
const avecDelai = <T>(f: () => Promise<T>, ms: number) => new Promise<T>((ok, ko) => {
  const t = setTimeout(() => ko(Object.assign(new Error('timeout'), { code: 'timeout' })), ms);
  f().then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); ko(e); });
});
async function run<T>(f: () => Promise<T>, ms = 30_000): Promise<Resultat<T>> {
  etape = 'départ';
  try { return { ok: true, valeur: await avecDelai(f, ms) }; } catch (e) {
    const code = (e as { code?: string })?.code;
    const m = code === 'copie' ? { texte: (e as Error).message, annule: false } : code === 'unsupported' ? { texte: 'Les comptes ne marchent que sur le téléphone. Vous pouvez continuer sans compte.', annule: false } : code === 'iphone' ? { texte: COMPTES_IPHONE, annule: false } : code === 'autre-compte' ? { texte: 'Ce n’est pas le compte à supprimer. Rien n’a été effacé : recommencez en choisissant le même compte.', annule: false } : messageErreur(e);
    if (code === 'timeout') m.texte += ` (étape : ${etape})`;
    return { ok: false, message: m.texte, annule: m.annule };
  }
}

/** Google : d'abord le sélecteur moderne d'Android ; si le téléphone ne sait pas l'afficher, repli sur l'ancien sélecteur de comptes. */
async function fenetreGoogle() {
  const p = plugin();
  try { return versCompte((await p.signInWithGoogle()).user)!; } catch (e) {
    if (surIphone() || messageErreur(e).annule || /network|timeout|unavailable/i.test(String((e as { code?: string })?.code ?? ''))) throw e;
    return versCompte((await p.signInWithGoogle({ useCredentialManager: false })).user)!;
  }
}
export const connecterGoogle = () => run(fenetreGoogle, 120_000);
export const connecterEmail = (email: string, mdp: string) => run(async () => { const p = plugin(); const r = await p.signInWithEmailAndPassword({ email: email.trim(), password: mdp }); return versCompte(r.user)!; });
export const creerCompteEmail = (email: string, mdp: string) => run(async () => { const p = plugin(); const r = await p.createUserWithEmailAndPassword({ email: email.trim(), password: mdp }); return versCompte(r.user)!; });
export const envoyerReinitialisation = (email: string) => run(async () => { const p = plugin(); await p.sendPasswordResetEmail({ email: email.trim() }); });
export const deconnecter = () => run(async () => { const p = plugin(); await p.signOut(); });
export const compteActuel = () => run(async () => versCompte((await (plugin()).getCurrentUser()).user));

/**
 * Supprime le compte en ligne. `mdp` sert à se réauthentifier pour un compte e-mail ; un compte Google repasse par la fenêtre Google.
 * `uid` : le compte à supprimer. Si un autre compte est choisi dans la fenêtre Google, on s'arrête : il ne doit jamais être supprimé à la place.
 */
export function supprimerCompteEnLigne(google: boolean, email: string, mdp: string, uid: string, avantSuppression?: (uid: string) => Promise<string>, dejaReconnectee = false) {
  let fini = false; // délai dépassé : la suite ne doit plus rien supprimer
  const encore = () => { if (fini) throw Object.assign(new Error('timeout'), { code: 'timeout' }); };
  return run(async () => {
    const p = plugin();
    // compte par code e-mail : la connexion toute fraîche par le code (faite avant) tient lieu de réauthentification
    if (!dejaReconnectee) { if (google) await fenetreGoogle(); else await p.signInWithEmailAndPassword({ email, password: mdp }); }
    encore();
    const u = (await p.getCurrentUser()).user;
    if (!u || u.uid !== uid) { await p.signOut().catch(() => undefined); throw Object.assign(new Error('autre compte'), { code: 'autre-compte' }); }
    // la copie chiffrée en ligne part avant le compte (les règles exigent d'être connectée pour l'effacer)
    // `avantSuppression` renvoie '' si c'est fait, sinon la raison, montrée telle quelle
    const raison = avantSuppression ? await avantSuppression(u.uid) : '';
    if (raison) throw Object.assign(new Error(raison), { code: 'copie' });
    encore();
    await p.deleteUser();
  }, google ? 180_000 : 90_000).finally(() => { fini = true; });
}
