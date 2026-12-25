// Aide aux traducteurs : un tableau à remplir (Excel, Google Sheets), puis son retour dans l'application.
//   node scripts/langues.mjs exporter ff "Fulfulde" fr     -> traductions/ff.csv
//   node scripts/langues.mjs importer ff "Fulfulde" fr [--relu] -> src/i18n/langues/ff.json (la langue apparaît dans Kiva)
// `fr` ou `en` : la langue affichée quand une phrase n'est pas traduite.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const cell = (s) => `"${String(s).replace(/"/g, '""')}"`;
/** Lit un CSV avec « ; » ou « , », guillemets et retours à la ligne. */
export function lireCsv(t) {
  t = t.replace(/^\uFEFF/, '');
  const sep = (t.split('\n')[0].match(/;/g) ?? []).length >= (t.split('\n')[0].match(/,/g) ?? []).length ? ';' : ',';
  const l = [[]]; let c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"') q = true;
    else if (x === sep) { l.at(-1).push(c); c = ''; }
    else if (x === '\n') { l.at(-1).push(c.replace(/\r$/, '')); c = ''; l.push([]); }
    else c += x;
  }
  l.at(-1).push(c); return l.filter((x) => x.length > 1);
}
/** Refuse une ligne qui a perdu un {} ou un numéro d'urgence. */
export function probleme(fr, tr) {
  if ((fr.match(/\{\}/g) ?? []).length !== (tr.match(/\{\}/g) ?? []).length) return 'il manque un {} (nombre ou nom)';
  for (const n of ['113', '117', '118']) if (new RegExp(`\\b${n}\\b`).test(fr) !== new RegExp(`\\b${n}\\b`).test(tr)) return `le numéro ${n} a changé`;
  return null;
}
export function convertir(csv) {
  const textes = {}, refus = [];
  for (const [, fr, , tr] of lireCsv(csv).slice(1)) {
    const v = (tr ?? '').trim(); if (!v || !fr) continue;
    const p = probleme(fr, v); if (p) refus.push(`« ${fr} » : ${p}`); else textes[fr] = v;
  }
  return { textes, refus };
}
async function phrases() {
  const { build } = await import('esbuild');
  const r = await build({ entryPoints: [path.join(racine, 'src/i18n/en.ts')], bundle: true, format: 'esm', write: false });
  const m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
  // 1 : urgence et signes d'alerte ; 2 : phrases courtes (boutons, titres) ; 3 : le reste
  const signes = new Set([...fs.readFileSync(path.join(racine, 'src/pages/aide/Signes.tsx'), 'utf8').matchAll(/>([^<>{}]{4,})</g)].map((x) => x[1].trim()));
  for (const x of fs.readFileSync(path.join(racine, 'src/domain/alertes.ts'), 'utf8').matchAll(/'([^'\n]{4,})'/g)) signes.add(x[1]);
  const rang = (f) => (signes.has(f) || /\b11[378]\b|urgence|maternité maintenant|tout de suite|sans attendre/i.test(f) ? 1 : f.length < 40 ? 2 : 3);
  return [...Object.entries(m.DICT), ...m.MOTIFS].map(([f, e]) => [rang(f), f, e]).sort((a, b) => a[0] - b[0]);
}
async function main([action, code, nom, base = 'fr', relu]) {
  if (!/^[a-z]{2,3}$/.test(code ?? '') || !['exporter', 'importer'].includes(action) || !['fr', 'en'].includes(base) || ['fr', 'en'].includes(code)) { console.log('Usage : node scripts/langues.mjs exporter|importer <code> "<nom>" fr|en [--relu]'); process.exit(1); }
  const csv = path.join(racine, `traductions/${code}.csv`), json = path.join(racine, `src/i18n/langues/${code}.json`);
  const deja = fs.existsSync(json) ? JSON.parse(fs.readFileSync(json, 'utf8')) : null;
  if (action === 'exporter') {
    const l = (await phrases()).map(([r, f, e]) => [r, f, e, deja?.textes[f] ?? ''].map(cell).join(';'));
    fs.mkdirSync(path.dirname(csv), { recursive: true });
    fs.writeFileSync(csv, '\uFEFF' + ['Priorité;Français;Anglais;' + cell(nom ?? deja?.nom ?? code), ...l].join('\r\n') + '\r\n');
    console.log(`${l.length} phrases dans ${csv}`); return;
  }
  const { textes, refus } = convertir(fs.readFileSync(csv, 'utf8'));
  refus.forEach((r) => console.log('Refusé :', r));
  fs.writeFileSync(json, JSON.stringify({ code, nom: nom ?? deja?.nom ?? code, base, relu: relu === '--relu', textes }, null, 1) + '\n');
  console.log(`${Object.keys(textes).length} phrases traduites, ${refus.length} refusées : ${json}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
