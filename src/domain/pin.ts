// Code de verrouillage : jamais gardé en clair. On garde seulement une empreinte PBKDF2-SHA256 avec un sel aléatoire.
export type PinRecord = { salt: string; hash: string; iter: number };
export const PIN_ITERATIONS = 150000;
export const FREE_TRIES = 5;

const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

async function derive(pin: string, salt: Uint8Array, iter: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: iter }, key, 256));
}
export async function hashPin(pin: string, iter = PIN_ITERATIONS): Promise<PinRecord> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: hex(salt), hash: await derive(pin, salt, iter), iter };
}
export async function checkPin(pin: string, rec: PinRecord): Promise<boolean> {
  const h = await derive(pin, unhex(rec.salt), rec.iter);
  let diff = h.length ^ rec.hash.length; // comparaison sans arrêt anticipé
  for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ (rec.hash.charCodeAt(i) || 0);
  return diff === 0;
}

/** Attente (en secondes) imposée après le nombre d'échecs donné : aucune avant 5, puis 30 s, 1 min, 5 min, 15 min, 1 h. */
export function delaySeconds(fails: number): number {
  if (fails < FREE_TRIES) return 0;
  return [30, 60, 300, 900, 3600][Math.min(fails - FREE_TRIES, 4)];
}
export const formatWait = (s: number) => (s >= 3600 ? '1 heure' : s >= 60 ? `${Math.ceil(s / 60)} min` : `${s} secondes`);
