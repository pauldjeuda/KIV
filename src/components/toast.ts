export type ToastMsg = { id: number; text: string; action?: { label: string; run: () => void } };
type L = (t: ToastMsg | null) => void;
let listener: L | null = null;
let n = 0;
let timer: number | undefined;

export function onToast(l: L) { listener = l; return () => { listener = null; }; }
export function showToast(text: string, action?: ToastMsg['action']) {
  window.clearTimeout(timer);
  listener?.({ id: ++n, text, action });
  timer = window.setTimeout(() => listener?.(null), 4000);
}
export function hideToast() { window.clearTimeout(timer); listener?.(null); }
