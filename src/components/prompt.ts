export type PromptReq = { title: string; placeholder?: string; initial?: string; ok?: string; text?: string; confirm?: boolean; info?: boolean; secret?: boolean; date?: { min?: string; max?: string }; alt?: string; choices?: string[]; resolve: (v: string | null) => void };
let ouverte: PromptReq | null = null;
let listener: ((r: PromptReq | null) => void) | null = null;
export function onPrompt(l: typeof listener) { listener = l; return () => { listener = null; }; }
/** Ouvre une petite fenêtre de saisie de texte. Renvoie le texte, ou null si annulé. */
export function askText(o: Omit<PromptReq, 'resolve'>): Promise<string | null> {
  return new Promise((resolve) => { if (!listener) { resolve(null); return; } ouverte = { ...o, resolve }; listener(ouverte); });
}
export function closePrompt() { ouverte = null; listener?.(null); }
/** Ferme sans réponse tout ce qui est ouvert (verrouillage) ; la vérification anti-robot écoute « kiva:lock » elle-même. */
export function fermerFenetres(): boolean { const r = ouverte; if (!r) return false; r.resolve(null); closePrompt(); return true; }
/** Demande de confirmation (sans champ de texte). */
export async function askConfirm(o: { title: string; text: string; ok?: string }): Promise<boolean> {
  return (await askText({ title: o.title, text: o.text, ok: o.ok, confirm: true })) !== null;
}
/** Information à lire, avec un seul bouton pour fermer. */
export async function askInfo(o: { title: string; text: string; ok?: string }): Promise<void> {
  await askText({ title: o.title, text: o.text, ok: o.ok ?? 'Fermer', confirm: true, info: true });
}
/** Choix d'une date. `alt` ajoute un second bouton (renvoie « alt »). */
export async function askDate(o: { title: string; text?: string; min?: string; max?: string; initial?: string; alt?: string; ok?: string }): Promise<{ value: string } | 'alt' | null> {
  const r = await askText({ title: o.title, text: o.text, date: { min: o.min, max: o.max }, initial: o.initial, alt: o.alt, ok: o.ok ?? 'Continuer' });
  if (r === null) return null;
  return r === '\u0000alt' ? 'alt' : { value: r };
}
/** Choix parmi quelques réponses. Renvoie la réponse choisie, ou null. */
export function askChoice(o: { title: string; text?: string; choices: string[] }): Promise<string | null> {
  return askText({ title: o.title, text: o.text, choices: o.choices, confirm: true });
}
