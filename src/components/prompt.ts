export type PromptReq = { title: string; placeholder?: string; initial?: string; ok?: string; resolve: (v: string | null) => void };
let listener: ((r: PromptReq | null) => void) | null = null;
export function onPrompt(l: typeof listener) { listener = l; return () => { listener = null; }; }
/** Ouvre une petite fenêtre de saisie de texte. Renvoie le texte, ou null si annulé. */
export function askText(o: Omit<PromptReq, 'resolve'>): Promise<string | null> {
  return new Promise((resolve) => { if (!listener) { resolve(null); return; } listener({ ...o, resolve }); });
}
export function closePrompt() { listener?.(null); }
