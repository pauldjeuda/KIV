import { useEffect } from 'react';
import { LANG, estTraduit } from './lang';
import { noterNonTraduit, traduire } from './traduire';

/** Texte français d'origine de chaque texte traduit (les comportements des écrans cherchent par texte français). */
export const origine = new WeakMap<Node, string>();
const derniere = new WeakMap<Node, string>(); // ce que nous avons écrit nous-mêmes
const ATTRS = ['placeholder', 'alt', 'title'];
const origineAttr = new WeakMap<Element, Record<string, string>>();
const deriniereAttr = new WeakMap<Element, Record<string, string>>();

function texte(n: Text) {
  const v = n.nodeValue ?? '';
  if (!v.trim() || derniere.get(n) === v) return;
  const p = n.parentElement?.tagName;
  if (p === 'SCRIPT' || p === 'STYLE' || n.parentElement?.closest('[translate="no"]')) return; // noms propres
  origine.set(n, v);
  const t = traduire(v);
  if (t === null) { noterNonTraduit(v); derniere.delete(n); return; }
  derniere.set(n, t); n.nodeValue = t;
}
function attr(e: Element, a: string) {
  const v = e.getAttribute(a); if (!v) return;
  if (deriniereAttr.get(e)?.[a] === v) return;
  const t = traduire(v);
  if (t === null) { noterNonTraduit(v); return; }
  origineAttr.set(e, { ...origineAttr.get(e), [a]: v }); deriniereAttr.set(e, { ...deriniereAttr.get(e), [a]: t }); e.setAttribute(a, t);
}
function parcourir(racine: Node) {
  if (racine.nodeType === 3) { texte(racine as Text); return; }
  if (racine.nodeType !== 1) return;
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  let n: Node | null; const liste: Text[] = [];
  while ((n = w.nextNode())) liste.push(n as Text);
  liste.forEach(texte);
  const els = (racine as Element).querySelectorAll?.(ATTRS.map((a) => `[${a}]`).join(',')) ?? [];
  [racine as Element, ...els].forEach((e) => ATTRS.forEach((a) => e.hasAttribute?.(a) && attr(e, a)));
}

/** Traduit tout ce qui s'affiche (et ce qui s'affichera plus tard) quand la langue n'est pas le français. */
export default function Traducteur() {
  useEffect(() => {
    if (!estTraduit) return;
    document.documentElement.lang = LANG;
    parcourir(document.body);
    const obs = new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') texte(m.target as Text);
        else if (m.type === 'attributes') attr(m.target as Element, m.attributeName!);
        else m.addedNodes.forEach(parcourir);
      }
    });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => obs.disconnect();
  }, []);
  return null;
}
