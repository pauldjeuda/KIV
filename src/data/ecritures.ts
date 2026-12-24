// File d'attente des écritures : une seule à la fois, dans l'ordre. Une écriture qui échoue n'est jamais oubliée en silence :
// elle est retentée une fois, puis la file s'arrête, l'écran prévient (EcritureHost) et « Réessayer » reprend là où elle s'était arrêtée.
type Tache = () => Promise<void>;
const file: Tache[] = [];
const ecouteurs = new Set<(enEchec: boolean) => void>();
let enCours: Promise<void> | null = null;
let enEchec = false;
let bloque = false;

const signaler = (v: boolean) => { if (enEchec !== v) { enEchec = v; ecouteurs.forEach((f) => f(v)); } };

async function vider() {
  while (file.length) {
    const t = file[0];
    try { await t(); } catch {
      try { await t(); } catch (e) { console.error('Écriture impossible', e); signaler(true); return; }
    }
    // la file a pu être abandonnée pendant l'attente (suppression des données)
    if (file[0] === t) file.shift();
  }
  signaler(false);
}
function lancer() { enCours ??= vider().finally(() => { enCours = null; if (file.length && !enEchec) lancer(); }); return enCours; }

/** Ajoute une écriture à la file. Sans effet si la base n'a pas pu être lue : on n'écrase jamais des données qu'on n'a pas vues. */
export function ecrire(t: Tache) {
  if (bloque) return;
  file.push(t);
  if (!enEchec) void lancer();
}
/** Attend que tout soit écrit. Vrai si la base est à jour. */
export async function toutEcrit(): Promise<boolean> { while (enCours) await enCours; return !enEchec && !file.length; }
/** Reprend les écritures arrêtées par une erreur. Vrai si tout est passé. */
export async function reessayer(): Promise<boolean> { if (enCours) await enCours; await lancer(); return toutEcrit(); }
/** Oublie les écritures en attente (juste avant un effacement complet). */
export async function abandonner() { file.length = 0; if (enCours) await enCours; file.length = 0; signaler(false); }
export const bloquerEcritures = (v: boolean) => { bloque = v; };
export const ecrituresBloquees = () => bloque;
export const ecrituresEnEchec = () => enEchec;
export function surEchec(f: (enEchec: boolean) => void) { ecouteurs.add(f); return () => { ecouteurs.delete(f); }; }
