import { origine } from '../i18n/Traducteur';
// Outils pour donner vie aux écrans générés depuis les maquettes (le HTML reste celui de la maquette).
export type Router = { push: (p: string, d?: any, a?: any) => void; goBack: () => void; canGoBack: () => boolean };
export type Ctx = { router: Router };
export type Behavior = (root: HTMLElement, ctx: Ctx) => void | (() => void);

/** Texte d'un élément, toujours en français : en anglais, on relit le texte d'origine gardé par le traducteur. */
export const txt = (e: Element) => {
  if (!origine) return (e.textContent ?? '').replace(/\s+/g, ' ').trim();
  let s = '';
  const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) s += origine.get(n) ?? n.nodeValue ?? '';
  return s.replace(/\s+/g, ' ').trim();
};
export const all = (root: ParentNode, sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];
export const byText = (root: ParentNode, sel: string, re: RegExp) => all(root, sel).filter((e) => re.test(txt(e)));

/** Capture le clic avant la navigation prévue par la maquette. */
export function intercept(el: Element, fn: (e: Event) => void) {
  const h = (e: Event) => { e.preventDefault(); e.stopPropagation(); fn(e); };
  (el as HTMLElement).dataset.h = '1';
  el.addEventListener('click', h, true);
  return () => el.removeEventListener('click', h, true);
}

/** Groupe à choix unique (boutons aria-pressed) : reprend le style « choisi » / « non choisi » de la maquette. */
export function choice(buttons: HTMLElement[], initial: number, onChange: (i: number, el: HTMLElement) => void) {
  const on = buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? buttons[0];
  const off = buttons.find((b) => b !== on)!;
  const ind = (b: HTMLElement) => b.lastElementChild as HTMLElement;
  const onInd = { css: ind(on).style.cssText, html: ind(on).innerHTML };
  const offInd = { css: ind(off).style.cssText, html: ind(off).innerHTML };
  const onBorder = on.style.borderColor, offBorder = off.style.borderColor;
  const paint = (sel: number) => buttons.forEach((b, i) => {
    const s = i === sel;
    b.setAttribute('aria-pressed', String(s));
    b.style.borderColor = s ? onBorder : offBorder;
    ind(b).style.cssText = s ? onInd.css : offInd.css;
    ind(b).innerHTML = s ? onInd.html : offInd.html;
  });
  paint(initial);
  const offs = buttons.map((b, i) => intercept(b, () => { paint(i); onChange(i, b); }));
  return () => offs.forEach((f) => f());
}

/** Bascule automatique des boutons aria-pressed non traités par l'écran : groupe à choix unique ou multiple, comme dans la maquette. */
export function autoToggle(root: HTMLElement) {
  const offs: (() => void)[] = [];
  const groups = new Map<Element, HTMLElement[]>();
  for (const b of all(root, 'button[aria-pressed]')) {
    if (b.dataset.h || !b.parentElement) continue;
    groups.set(b.parentElement, [...(groups.get(b.parentElement) ?? []), b]);
  }
  for (const [, bs] of groups) {
    const pressed = bs.filter((b) => b.getAttribute('aria-pressed') === 'true');
    const single = pressed.length === 1 && bs.length > 1;
    const on = pressed[0], off = bs.find((b) => b.getAttribute('aria-pressed') !== 'true');
    const onCheck = on?.querySelector('svg')?.outerHTML;
    const hasCheck = !!on && !!off && !!onCheck && !off.querySelector('svg');
    const sty = (b?: HTMLElement) => b ? { bg: b.style.background, bc: b.style.borderColor, c: b.style.color, w: b.style.fontWeight } : null;
    const onS = sty(on), offS = sty(off);
    const paint = (b: HTMLElement, s: boolean) => {
      b.setAttribute('aria-pressed', String(s));
      const t = s ? onS : offS;
      if (t && onS && offS) { if (onS.bc !== offS.bc) b.style.borderColor = t.bc; if (onS.bg !== offS.bg && !b.dataset.keepBg) b.style.background = t.bg; if (onS.c !== offS.c) b.style.color = t.c; if (onS.w !== offS.w) b.style.fontWeight = t.w; }
      if (hasCheck) { b.querySelector('svg')?.remove(); if (s) b.insertAdjacentHTML('afterbegin', onCheck!); }
    };
    bs.forEach((b) => offs.push(intercept(b, () => {
      if (single) bs.forEach((o) => paint(o, o === b));
      else paint(b, b.getAttribute('aria-pressed') !== 'true');
    })));
  }
  return () => offs.forEach((f) => f());
}

/** Montre ou cache un élément en gardant son affichage d'origine (par exemple flex). */
export function setShown(el: HTMLElement, shown: boolean) {
  if (el.dataset.disp === undefined) el.dataset.disp = el.style.display;
  el.style.display = shown ? el.dataset.disp : 'none';
}

/** [NOUVEAU] Carte douce avec un titre, un texte et des boutons. Tout est posé comme du texte, jamais comme du HTML. */
export function carte(o: { sur?: string; titre: string; texte?: string; bg?: string; boutons?: [string, () => void][] }): HTMLElement {
  const c = document.createElement('div'); c.dataset.carte = '1'; c.dataset.nv = '1';
  c.style.cssText = `display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:28px;background:${o.bg ?? '#FFEBC7'};color:#121F49;flex-shrink:0`;
  const ligne = (t: string, css: string) => { const s = document.createElement('span'); s.textContent = t; s.style.cssText = css; c.appendChild(s); };
  if (o.sur) ligne(o.sur, 'font-size:12px;font-weight:800;color:#365766');
  ligne(o.titre, "font-family:'Baloo 2',sans-serif;font-weight:800;font-size:18px;line-height:1.2");
  if (o.texte) ligne(o.texte, 'font-size:14px;line-height:1.45;white-space:pre-line');
  if (o.boutons?.length) {
    const r = document.createElement('div'); r.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:4px';
    o.boutons.forEach(([label, fn]) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.nv = '1'; b.textContent = label;
      b.style.cssText = 'border:0;background:#FFFFFF;border-radius:24px;min-height:48px;padding:0 16px;font-family:inherit;font-weight:800;font-size:14px;color:#121F49;cursor:pointer';
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
      r.appendChild(b);
    });
    c.appendChild(r);
  }
  return c;
}
