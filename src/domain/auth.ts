// Compte : règles pures (validation et messages). Aucune donnée de santé ne passe par ici.

export const emailValide = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

/** Renvoie le message à montrer, ou null si tout va bien. */
export function verifierInscription(email: string, mdp: string, confirmation: string): string | null {
  if (!emailValide(email)) return 'Entrez une adresse e-mail valide';
  if (mdp.length < 8) return 'Le mot de passe doit avoir au moins 8 caractères';
  if (mdp !== confirmation) return 'Les deux mots de passe ne sont pas les mêmes';
  return null;
}
export function verifierConnexion(email: string, mdp: string): string | null {
  if (!emailValide(email)) return 'Entrez une adresse e-mail valide';
  if (!mdp) return 'Entrez votre mot de passe';
  return null;
}

/** Traduit une erreur de Firebase en phrase simple. `annule` = la personne a fermé la fenêtre : rien à dire. */
export function messageErreur(e: unknown): { texte: string; annule: boolean } {
  const err = e as { code?: string; message?: string } | undefined;
  const code = String(err?.code ?? '');
  const msg = String(err?.message ?? e ?? '');
  const t = (texte: string) => ({ texte, annule: false });
  if (/cancel|SIGN_IN_CANCELED|12501|16/i.test(code) || /cancel/i.test(msg)) return { texte: '', annule: true };
  if (code === 'timeout') return t('Pas de réponse du service de connexion. Vérifiez votre réseau et réessayez.');
  if (/network|unavailable/i.test(code) || /network|timeout|Unable to resolve host/i.test(msg)) return t('Pas de réseau pour le moment. Kiva fonctionne sans compte : vous pouvez continuer.');
  if (/operation-not-allowed/.test(code) || /OPERATION_NOT_ALLOWED/.test(msg)) return t('Ce mode de connexion n’est pas encore activé sur le serveur (console Firebase : Authentication, Méthode de connexion).');
  if (/CONFIGURATION_NOT_FOUND|configuration-not-found/i.test(code + msg)) return t('Le service de connexion n’est pas encore configuré (console Firebase : Authentication, Commencer).');
  if (/API key|api-key|API_KEY|blocked|app-not-authorized|developer.?error|\b10:|12500/i.test(code + msg)) return t('La connexion est refusée pour cette version de l’application (clé ou empreinte non reconnue dans Firebase).');
  if (/no credential|NoCredential|no matching|Cannot find a matching/i.test(msg)) return t('Aucun compte Google disponible sur ce téléphone. Ajoutez un compte Google dans les réglages d’Android.');
  if (/email-already-in-use/.test(code)) return t('Un compte existe déjà avec cet e-mail. Essayez de vous connecter.');
  if (/weak-password/.test(code)) return t('Mot de passe trop simple : 8 caractères au moins');
  if (/invalid-email/.test(code)) return t('Cette adresse e-mail n’est pas valide');
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return t('E-mail ou mot de passe incorrect');
  if (/too-many-requests/.test(code)) return t('Trop d’essais. Réessayez dans quelques minutes.');
  if (/permission[-_ ]denied|PERMISSION_DENIED/i.test(code + msg)) return t('Accès refusé par la base en ligne. Vérifiez que vous êtes connectée et que les règles Firestore sont publiées.');
  if (/not[-_ ]found|does not exist|NOT_FOUND/i.test(code + msg) && /firestore|database|datastore/i.test(msg)) return t('La base en ligne (Firestore) n’est pas encore créée dans la console Firebase.');
  if (/user-disabled/.test(code)) return t('Ce compte est désactivé');
  if (/requires-recent-login/.test(code)) return t('Pour votre sécurité, reconnectez-vous puis recommencez');
  if (/no .*client.?id|default_web_client_id|google-services|not.*configured/i.test(msg)) return t('La connexion Google n’est pas encore configurée dans cette version');
  const detail = (code || msg).replace(/\s+/g, ' ').slice(0, 70);
  return t(`La connexion n’a pas pu se faire. Réessayez plus tard.${detail ? ` (${detail})` : ''}`);
}

/** Prénom proposé à partir du nom du compte Google (premier mot), ou chaîne vide. */
export const prenomDepuisNom = (nom: string | null | undefined) => (nom ?? '').trim().split(/\s+/)[0]?.slice(0, 30) ?? '';
