// Chiffrement de la sauvegarde : fait sur le téléphone. Le mot de passe n'est jamais gardé ni envoyé ; sans lui, la copie est illisible.
const ITER = 250_000;
const b64 = (b: Uint8Array) => { let s = ''; b.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export type Paquet = { v: 1; iter: number; salt: string; iv: string; ct: string };

async function cle(mdp: string, salt: Uint8Array, iter: number) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function chiffrer(texte: string, mdp: string): Promise<Paquet> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cle(mdp, salt, ITER), new TextEncoder().encode(texte)));
  return { v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}
/** Renvoie le texte, ou null si le mot de passe est faux ou si la copie est abîmée. */
export async function dechiffrer(p: Paquet, mdp: string): Promise<string | null> {
  try {
    if (p.v !== 1 || !Number.isInteger(p.iter) || p.iter < 100_000 || p.iter > 2_000_000) return null;
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p.iv) as BufferSource }, await cle(mdp, unb64(p.salt), p.iter), unb64(p.ct) as BufferSource);
    return new TextDecoder().decode(clair);
  } catch { return null; }
}
export const motDePasseValide = (m: string) => m.length >= 8;
