import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import type { Compte, Resultat } from './auth';
import { verifierHumain } from './robot';
import { comptesInclus, COMPTES_IPHONE } from './plateforme';

/**
 * Code de connexion reçu par e-mail. Le service est un petit script Google gratuit (docs/CODE-EMAIL.md) ;
 * il ne reçoit que l'adresse e-mail et le code. Aucune donnée de santé.
 * Collez ici l'adresse « application Web » donnée par Google après le déploiement du script.
 */
export const URL_SERVICE_CODE = 'https://script.google.com/macros/s/AKfycbzPaIqhLJ9ah-Kw1GjRxqotlEW35ztFjQ-lcL5To10s8RyyctOk32OIgDkJIyH4vX_LDA/exec';
/** Réglages modifiables par les tests. */
export const config = { url: URL_SERVICE_CODE, natif: () => Capacitor.isNativePlatform(), requeteNative: () => Capacitor.isNativePlatform(),
  postNatif: (url: string, data: string) => CapacitorHttp.post({ url, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, data, responseType: 'json', connectTimeout: 20_000, readTimeout: 20_000 }) as Promise<{ data: unknown }> };
export const CODE_LONGUEUR = 6;

/** Adresse qui attend son code (gardée en mémoire seulement). */
let enAttente = '';
export const emailEnAttente = () => enAttente;
export const oublierEmail = () => { enAttente = ''; };
export const masquer = (e: string) => { const [u, d] = e.split('@'); return u && d ? `${u.slice(0, 2)}${'•'.repeat(Math.max(2, u.length - 2))}@${d}` : e; };

export const MESSAGE_CODE_FAUX = 'Ce code ne correspond pas.';
const MESSAGES: Record<string, string> = {
  email: 'Cette adresse e-mail ne semble pas correcte.',
  attendre: 'Un code vient d’être envoyé. Patientez une minute avant d’en demander un autre.',
  trop: 'Trop de demandes pour cette adresse. Réessayez dans une heure.',
  robot: 'La vérification n’a pas abouti. Réessayez, ou utilisez le mot de passe ou Google.',
  quota: 'Le service est très sollicité aujourd’hui. Réessayez demain, ou utilisez le mot de passe ou Google.',
  expire: 'Ce code a expiré. Demandez-en un nouveau.',
  faux: MESSAGE_CODE_FAUX,
  technique: 'Le service d’envoi a un souci. Réessayez dans un moment.',
};

async function appeler(corps: object): Promise<{ ok: boolean; erreur?: string; token?: string }> {
  if (!config.url) return { ok: false, erreur: 'config' };
  try {
    // sur le téléphone : requête native (pas de blocage « CORS », les redirections de Google sont suivies)
    if (config.requeteNative()) {
      const r = await config.postNatif(config.url, JSON.stringify(corps));
      const d = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
      return d && typeof d === 'object' ? d : { ok: false, erreur: 'technique' };
    }
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20_000);
    try {
      // « text/plain » évite la pré-vérification des navigateurs : le script Google ne la gère pas
      const r = await fetch(config.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corps), signal: ctrl.signal });
      return await r.json();
    } finally { clearTimeout(t); }
  } catch { return { ok: false, erreur: 'reseau' }; }
}
const message = (c?: string) => c === 'config' ? 'L’envoi du code par e-mail n’est pas encore activé. Utilisez Google ou le mot de passe pour l’instant.'
  : c === 'reseau' ? 'Pas de réseau pour le moment. Vérifiez votre connexion.' : MESSAGES[c ?? ''] ?? MESSAGES.technique;

/** Demande l'envoi d'un code à cette adresse. */
export async function demanderCode(email: string): Promise<Resultat> {
  // aucun code n'est envoyé si la connexion ne peut pas aboutir ensuite
  if (!comptesInclus()) return { ok: false, message: COMPTES_IPHONE, annule: false };
  const e = email.trim().toLowerCase();
  const jeton = await verifierHumain();
  if (jeton === null) return { ok: false, message: MESSAGES.robot, annule: false };
  const r = await appeler({ action: 'envoyer', email: e, ...(jeton ? { jeton } : {}) });
  if (!r.ok) return { ok: false, message: message(r.erreur), annule: false };
  enAttente = e;
  return { ok: true, valeur: undefined };
}

/** Vérifie le code ; s'il est bon, la personne est connectée à Firebase avec le jeton reçu. */
export async function verifierCode(code: string): Promise<Resultat<Compte>> {
  const email = enAttente;
  const r = await appeler({ action: 'verifier', email, code });
  if (!r.ok || !r.token) return { ok: false, message: message(r.erreur), annule: false };
  if (!config.natif()) return { ok: false, message: 'Les comptes ne marchent que sur le téléphone. Vous pouvez continuer sans compte.', annule: false };
  try {
    // le plugin n'est jamais renvoyé par une fonction async (voir auth.ts)
    const p = FirebaseAuthentication;
    const u = (await p.signInWithCustomToken({ token: r.token })).user;
    if (!u) return { ok: false, message: message('technique'), annule: false };
    enAttente = '';
    return { ok: true, valeur: { uid: u.uid, email, nom: '', google: false, code: true } };
  } catch { return { ok: false, message: 'La connexion a échoué. Demandez un nouveau code.', annule: false }; }
}
