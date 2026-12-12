export type PromptReq = { title: string; placeholder?: string; initial?: string; ok?: string; text?: string; confirm?: boolean; resolve: (v: string | null) => void };
let listener: ((r: PromptReq | null) => void) | null = null;
export function onPrompt(l: typeof listener) { listener = l; return () => { listener = null; }; }
/** Ouvre une petite fenêtre de saisie de texte. Renvoie le texte, ou null si annulé. */
export function askText(o: Omit<PromptReq, 'resolve'>): Promise<string | null> {
  return new Promise((resolve) => { if (!listener) { resolve(null); return; } listener({ ...o, resolve }); });
}
export function closePrompt() { listener?.(null); }
/** Demande de confirmation (sans champ de texte). */
export async function askConfirm(o: { title: string; text: string; ok?: string }): Promise<boolean> {
  return (await askText({ title: o.title, text: o.text, ok: o.ok, confirm: true })) !== null;
}
