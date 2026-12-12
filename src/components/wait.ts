type L = (on: boolean) => void;
let listener: L | null = null;
export function onWait(l: L) { listener = l; return () => { listener = null; }; }

/** Simule une attente de `ms` ; les trois points n'apparaissent qu'après 0,5 s. */
export function withWait(ms: number, then: () => void) {
  const show = window.setTimeout(() => listener?.(true), 500);
  window.setTimeout(() => { window.clearTimeout(show); listener?.(false); then(); }, ms);
}
