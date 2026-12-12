// Convertit design/ecrans/*.html en composants React (src/pages/<zone>/<Nom>.tsx)
// et extrait les gros SVG dans src/assets. Exécuter : node scripts/convert.mjs
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'design/ecrans');
const OUT = path.join(ROOT, 'src/pages');
const ASSETS = path.join(ROOT, 'src/assets');

const ZONES = {
  lancement: ['Splash', 'Bienvenue', 'Confidentialite', 'Ensemble', 'Objectif'],
  compte: ['Compte', 'Otp', 'OtpErreur', 'Connexion', 'Recuperation', 'PermNotif'],
  accueil: ['Accueil', 'Grossesse8', 'Grossesse22', 'Grossesse36', 'PostAccueil'],
  saisie: ['Saisie', 'Regles', 'Symptomes', 'Humeur', 'Enregistre', 'Toast', 'Quitter'],
  calendrier: ['Calendrier', 'Analyses', 'Vide'],
  grossesse: ['Bebe', 'Semaine', 'Semaines', 'Suivi', 'Naissance'],
  naissance: ['PostBebe', 'Moral', 'PostSignes'],
  perte: ['Perte', 'PerteCorps', 'PerteSoutien'],
  aide: ['Aide', 'Signes', 'Proche', 'Soutien'],
  explorer: ['Explorer', 'Article', 'Nutrition'],
  moi: ['Profil', 'Rappels', 'Reglages', 'Supprimer', 'Code'],
  etats: ['Chargement', 'HorsLigne', 'Erreur', 'MiseAJour'],
  anim: ['AnimSplash', 'AnimAttente', 'AnimBebe', 'AnimSucces'],
};
const SHEET = new Set(['Saisie', 'Regles', 'Symptomes', 'Humeur', 'PermNotif', 'Supprimer', 'MiseAJour', 'Quitter']);
const zoneOf = {};
for (const [z, l] of Object.entries(ZONES)) for (const n of l) zoneOf[n] = z;

const ATTR = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength',
  colspan: 'colSpan', autocomplete: 'autoComplete', inputmode: 'inputMode', 'accept-charset': 'acceptCharset', autofocus: 'autoFocus',
  spellcheck: 'spellCheck', contenteditable: 'contentEditable', srcset: 'srcSet', crossorigin: 'crossOrigin' };
const camel = (s) => s.replace(/[-:]([a-z])/g, (_, c) => c.toUpperCase());
const VOID = new Set(['input', 'br', 'hr', 'img', 'meta', 'link']);

const svgHashToFile = new Map();
let svgCount = {};

function styleObj(str) {
  const o = new Map();
  for (const decl of str.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (!k) continue;
    const key = k.startsWith('--') ? JSON.stringify(k) : camel(k.replace(/^-ms-/, 'ms-').replace(/^-webkit-/, 'Webkit-'));
    const kk = k.startsWith('-webkit-') ? 'Webkit' + camel(k.slice(7)) : key;
    o.set(kk, JSON.stringify(v));
  }
  return `{{${[...o].map(([k, v]) => `${k}:${v}`).join(',')}}}`;
}

function esc(t) {
  if (/[{}<>&]|^\s|\s$/.test(t) || /\\/.test(t)) return `{${JSON.stringify(t)}}`;
  return t;
}

function attrs(el, page, extra = {}) {
  const out = [];
  for (const a of el.attributes) {
    let n = a.name, v = a.value;
    if (n === 'style') { out.push(`style=${styleObj(v)}`); continue; }
    if (n === 'href' && el.localName === 'a') continue;
    if (n === 'xmlns' || n.startsWith('xmlns:')) continue;
    if (n === 'xlink:href') n = 'xlinkHref';
    else if (ATTR[n]) n = ATTR[n];
    else if (el.namespaceURI === 'http://www.w3.org/2000/svg' || n.includes('-')) {
      if (!n.startsWith('aria-') && !n.startsWith('data-')) n = camel(n);
    }
    if (el.localName === 'input' && n === 'checked') { out.push('defaultChecked'); continue; }
    if (el.localName === 'input' && n === 'value') { out.push(`defaultValue=${JSON.stringify(v)}`); continue; }
    if (['disabled', 'checked', 'required', 'selected', 'readOnly', 'hidden'].includes(n) && v === '') { out.push(n); continue; }
    if (['rows', 'cols', 'maxLength', 'tabIndex', 'colSpan'].includes(n) && /^\d+$/.test(v)) { out.push(`${n}={${v}}`); continue; }
    out.push(`${n}=${JSON.stringify(v)}`);
  }
  return out.join(' ');
}

function toRouteName(href) {
  const m = href.match(/^(\w+)\.dc\.html$/);
  return m ? m[1] : null;
}

function serializeSvgFile(svg) {
  let s = svg.outerHTML;
  s = s.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"');
  // retire style et aria-hidden du <svg> : portés par <img>
  s = s.replace(/^(<svg[^>]*?)\sstyle="[^"]*"/, '$1');
  return s;
}

function node(n, page, depth, ctx) {
  if (n.nodeType === 1 && n.getAttribute('style')?.includes('width:390px;height:844px')) n.setAttribute('style', n.getAttribute('style').replace('width:390px;height:844px', 'width:100%;height:100%'));
  if (n.nodeType === 1 && n.localName === 'svg' && n.getAttribute('width') === '390' && n.getAttribute('height') === '844') { n.setAttribute('width', '100%'); n.setAttribute('height', '100%'); n.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }
  if (n.nodeType === 3) {
    const t = n.textContent;
    if (!t.trim() && /\n/.test(t)) return '';
    return esc(t);
  }
  if (n.nodeType !== 1) return '';
  const tag = n.localName;
  if (tag === 'style') return `<style>{${JSON.stringify(n.textContent)}}</style>`;
  if (tag === 'script' || tag === 'helmet' || tag === 'link') return '';
  if (tag === 'svg') {
    const html = n.outerHTML;
    const hasText = !!n.querySelector('text') || page === 'Enregistre';
    if (page === 'Enregistre') {
      const c = n.querySelector('circle[cx="285"][cy="196"][r="30"]'); const k = c?.nextElementSibling;
      if (c && k) { c.setAttribute('class', 'ok-c'); k.setAttribute('class', 'ok-k'); k.setAttribute('pathLength', '1'); }
    }
    if (html.length > 1500 && !hasText) {
      const file = serializeSvgFile(n);
      const h = crypto.createHash('md5').update(file).digest('hex');
      let name = svgHashToFile.get(h);
      if (!name) {
        svgCount[page] = (svgCount[page] || 0) + 1;
        name = `${page}-${svgCount[page]}`;
        svgHashToFile.set(h, name);
        fs.writeFileSync(path.join(ASSETS, name + '.svg'), file);
      }
      ctx.imports.add(name);
      const st = n.getAttribute('style') || '';
      const w = n.getAttribute('width'), hh = n.getAttribute('height');
      const sty = (st ? st : '') + (st && !st.endsWith(';') ? ';' : '') + 'display:block';
      const aria = n.getAttribute('aria-label');
      const wa = w ? ` width=${JSON.stringify(w)}` : '';
      const ha = hh ? ` height=${JSON.stringify(hh)}` : '';
      return `<img src={svg_${name.replace(/[^\w]/g, '_')}} alt=${JSON.stringify(aria || '')}${wa}${ha} draggable={false} style=${styleObj(sty)} />`;
    }
  }
  let a = attrs(n, page);
  const kids = [...n.childNodes].map((c) => node(c, page, depth + 1, ctx)).join('');
  if (tag === 'a') {
    const href = n.getAttribute('href') || '';
    const rn = toRouteName(href);
    if (rn) {
      ctx.usesA = true;
      return `<A to=${JSON.stringify(rn)}${rn === page ? ' soon' : ''} ${a}>${kids}</A>`;
    }
    return `<a href=${JSON.stringify(href)} ${a}>${kids}</a>`;
  }
  if (tag === 'textarea') return `<textarea${a ? ' ' + a : ''} defaultValue={${JSON.stringify(n.textContent)}} />`;
  if (tag === 'button' && !n.hasAttribute('type')) a += ' type="button"';
  const jtag = tag;
  if (VOID.has(tag)) return `<${jtag} ${a} />`;
  return `<${jtag}${a ? ' ' + a : ''}>${kids}</${jtag}>`;
}

fs.mkdirSync(ASSETS, { recursive: true });
for (const f of fs.readdirSync(ASSETS)) if (f.endsWith('.svg') && /^[A-Z]/.test(f)) fs.rmSync(path.join(ASSETS, f));

const names = fs.readdirSync(SRC).filter((f) => f.endsWith('.html')).map((f) => f.replace('.html', ''));
const report = [];
for (const name of names) {
  const zone = zoneOf[name];
  if (!zone) continue; // références : Bibliotheque, Main, Icons
  const dom = new JSDOM(fs.readFileSync(path.join(SRC, name + '.html'), 'utf8'));
  const x = dom.window.document.querySelector('x-dc');
  const ctx = { imports: new Set(), usesA: false };
  const tops = [...x.children].filter((c) => !['helmet', 'script'].includes(c.localName));
  const root = tops.find((c) => c.localName === 'div');
  // barre du bas : fournie par l'application
  const nav = root.querySelector(':scope > nav');
  const hadNav = !!nav;
  if (nav) nav.remove();
  const rootStyle = root.getAttribute('style') || '';
  const firstBg = (root.firstElementChild?.getAttribute('style') || '').match(/background:(#[0-9A-Fa-f]{3,8})/)?.[1];
  const rootBg = rootStyle.match(/background:(#[0-9A-Fa-f]{3,8})/)?.[1] || '#FEFAEF';
  const topBg = firstBg || rootBg;
  const size = rootStyle.match(/width:(\d+)px;height:(\d+)px/);
  const isCanvas = size && +size[1] !== 390;
  // racine adaptative
  // la page défile quand le contenu dépasse (petits écrans) : le panneau ne se comprime plus
  root.setAttribute('style', rootStyle.replace(/width:\d+px/, 'width:100%').replace(/height:\d+px/, 'height:100%').replace(/overflow:hidden;?/, 'overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;'));
  for (const c of root.children) { const cs = c.getAttribute('style') || ''; if (/min-height:0/.test(cs)) c.setAttribute('style', cs.replace(/min-height:0;?/, '')); }
  const extraTops = tops.filter((c) => c !== root).map((c) => node(c, name, 1, ctx)).join('');
  const body = node(root, name, 1, ctx);
  const imports = [...ctx.imports].map((n) => `import svg_${n.replace(/[^\w]/g, '_')} from '../../assets/${n}.svg';`).join('\n');
  const title = dom.window.document.title;
  const code = `// Généré par scripts/convert.mjs depuis design/ecrans/${name}.html (${title}). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
${ctx.usesA ? "import A from '../../components/A';" : ''}
${imports}

export const meta = { name: ${JSON.stringify(name)}, title: ${JSON.stringify(title)}, topBg: ${JSON.stringify(topBg)}, bg: ${JSON.stringify(rootBg)}, hadTabBar: ${hadNav} };

export function ${name}Body() {
  return (
    <>
      ${extraTops}${body}
    </>
  );
}

export default function ${name}() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}${hadNav ? ' tabs' : ''}${SHEET.has(name) ? ' sheet' : ''}>
      <${name}Body />
    </Screen>
  );
}
`;
  fs.mkdirSync(path.join(OUT, zone), { recursive: true });
  fs.writeFileSync(path.join(OUT, zone, name + '.tsx'), code);
  report.push(`${zone}/${name} nav=${hadNav} size=${size?.[1]}x${size?.[2]}`);
}
console.log(report.join('\n'));
console.log('svg:', svgHashToFile.size);
