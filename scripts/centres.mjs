// Liste des centres de santé du Cameroun, embarquée dans l'application pour marcher sans réseau.
// Source : OpenStreetMap (© les contributeurs d'OpenStreetMap, licence ODbL), par l'API publique Overpass.
// Lancé par GitHub (.github/workflows/centres.yml). Usage : node scripts/centres.mjs
import fs from 'fs';
const SERVEURS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function demander(q) {
  for (let essai = 0; essai < 15; essai++) {
    try {
      const r = await fetch(SERVEURS[essai % SERVEURS.length], { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Kiva (github.com/pauldjeuda/KIV)' }, signal: AbortSignal.timeout(240000) });
      if (r.ok) { const j = await r.json(); if (!j.remark) return j.elements; console.log('remarque', j.remark); } else console.log(r.status, SERVEURS[essai % SERVEURS.length]);
    } catch (e) { console.log('essai', essai, String(e)); }
    await attendre(Math.min(60000, 15000 * (essai + 1)));
  }
  throw new Error('Overpass ne répond pas');
}
const T = '[out:json][timeout:200];', CM = 'area["ISO3166-1"="CM"][admin_level=2]->.c;';
const SOINS = (z) => `(nwr[amenity~"^(hospital|clinic|doctors)$"](area.${z});nwr[healthcare~"^(hospital|clinic|centre|center|doctor|midwife|birthing_centre|birthing_center|health_post|dispensary)$"](area.${z}););`;
const bruts = await demander(`${T}${CM}${SOINS('c')}out center tags;`);
const villes = (await demander(`${T}${CM}node[place~"^(city|town)$"](area.c);out;`)).filter((v) => v.tags?.name).map((v) => ({ n: v.tags['name:fr'] ?? v.tags.name, a: v.lat, o: v.lon, g: v.tags.place === 'city' }));
const regions = (await demander(`${T}${CM}rel[boundary=administrative][admin_level=4](area.c);out tags;`)).filter((r) => r.tags?.name).map((r) => ({ id: r.id, n: (r.tags['name:fr'] ?? r.tags.name).replace(/^R[ée]gion d[ue]( l[a’'])? ?/i, '') }));
console.log('bruts', bruts.length, 'villes', villes.length, 'régions', regions.map((r) => r.n).join(', '));
const region = new Map();
for (const [i, r] of regions.entries()) { for (const e of await demander(`${T}area(${3600000000 + r.id})->.r;${SOINS('r')}out ids;`)) region.set(e.type + e.id, i); await attendre(3000); }

const rad = Math.PI / 180;
const km = (a, o, a2, o2) => { const x = Math.sin(((a2 - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(a2 * rad) * Math.sin(((o2 - o) * rad) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const norme = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
// h hôpital, m maternité ou sage-femme, c centre de santé ou clinique, d cabinet
// ce ne sont pas des lieux où aller pour une grossesse ou une urgence
const INTRUS = /morgue|mortuary|dent(aire|iste|al)|v[ée]t[ée]rin|veterinar|\blabo|pharmac|opti(que|cien|cal)|ophtal|lunett|stade|stadium|naturopath|tradi(tion|prat)|^test\b|^(doctor|cabinet|clinique|clinic|hospital|h[ôo]pital|cma|csi)$/i;
// le nom est souvent plus juste que la catégorie notée sur la carte
const PETIT = /centre (m[ée]dico|m[ée]dical|de sant)|\bcsi\b|\bcma\b|health (cent|post)|\bh\.?c\b|dispensaire|dispensary|clini(que|c)\b|infirmerie/i;
const type = (t) => (/h[ôo]pita|hospital/i.test(t.name) ? 'h' : PETIT.test(t.name) && !/maternit/i.test(t.name) ? 'c' : t.amenity === 'hospital' || t.healthcare === 'hospital' ? 'h' : /midwife|birth/.test(t.healthcare ?? '') || /maternit/i.test(t.name) ? 'm' : t.amenity === 'doctors' || t.healthcare === 'doctor' ? 'd' : 'c');
// numéros camerounais seulement : 9 chiffres commençant par 6 ou 2
const tel = (t) => { for (const x of (t.phone ?? t['contact:phone'] ?? t['contact:mobile'] ?? '').split(/[;,/]/)) { const n = x.replace(/\D/g, '').replace(/^(00)?237/, ''); if (/^[62]\d{8}$/.test(n)) return '+237' + n; } return ''; };
const l = [];
for (const e of bruts) {
  const t = e.tags ?? {}, a = e.lat ?? e.center?.lat, o = e.lon ?? e.center?.lon, n = (t['name:fr'] ?? t.name ?? '').replace(/\s+/g, ' ').trim();
  if (n.length < 3 || a === undefined || t.disused || t['disused:amenity'] || t.abandoned || t.veterinary || t['healthcare:speciality'] === 'dentist' || INTRUS.test(n)) continue;
  if (l.some((x) => norme(x[0]) === norme(n) && km(x[2], x[3], a, o) < 0.4)) continue;
  // une grande ville passe avant ses quartiers et ses banlieues
  const pres = villes.map((x) => ({ n: x.n, g: x.g, d: km(x.a, x.o, a, o) })).sort((x, y) => x.d - y.d), v = pres.find((x) => x.g && x.d < 12) ?? pres[0];
  l.push([n.slice(0, 80), type({ ...t, name: n }), +a.toFixed(4), +o.toFixed(4), tel(t), v && v.d < 40 ? v.n : '', region.get(e.type + e.id) ?? -1]);
}
l.sort((x, y) => x[6] - y[6] || x[5].localeCompare(y[5]) || x[0].localeCompare(y[0]));
if (l.length < 300) throw new Error(`Seulement ${l.length} centres : liste refusée, l'ancienne est gardée`);
fs.mkdirSync('src/content/donnees', { recursive: true });
fs.writeFileSync('src/content/donnees/centres.json', JSON.stringify({ maj: new Date().toISOString().slice(0, 10), source: '© les contributeurs d’OpenStreetMap (ODbL)', regions: regions.map((r) => r.n), centres: l }).replace(/\],\[/g, '],\n['));
console.log('gardés', l.length, 'avec téléphone', l.filter((x) => x[4]).length, 'sans région', l.filter((x) => x[6] < 0).length);
