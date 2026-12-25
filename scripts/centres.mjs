// Liste des centres de santé du Cameroun, embarquée dans l'application pour marcher sans réseau.
// Source : OpenStreetMap (© les contributeurs d'OpenStreetMap, licence ODbL), extrait du Cameroun publié par Geofabrik.
// Lancé par GitHub (.github/workflows/centres.yml), qui prépare les trois fichiers GeoJSON. Usage : node scripts/centres.mjs <dossier>
import fs from 'fs';
const dossier = process.argv[2] ?? '.';
const lire = (f) => JSON.parse(fs.readFileSync(`${dossier}/${f}.geojson`, 'utf8')).features;
const points = (g) => (g.type === 'Point' ? [g.coordinates] : g.type === 'LineString' ? g.coordinates : g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : []);
/** Milieu du bâtiment (ou le point lui-même), en [longitude, latitude]. */
const milieu = (g) => { const p = points(g); if (!p.length) return null; const xs = p.map((x) => x[0]), ys = p.map((x) => x[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
const dansAnneau = (x, y, a) => { let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > y) !== (a[j][1] > y) && x < ((a[j][0] - a[i][0]) * (y - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) d = !d; return d; };
const dans = (x, y, g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some((p) => dansAnneau(x, y, p[0]) && !p.slice(1).some((t) => dansAnneau(x, y, t)));

const bruts = lire('soins');
const villes = lire('villes').filter((v) => v.properties.name && v.geometry.type === 'Point').map((v) => ({ n: v.properties['name:fr'] ?? v.properties.name, a: v.geometry.coordinates[1], o: v.geometry.coordinates[0] }));
const regions = lire('regions').filter((r) => r.properties.admin_level === '4' && r.properties.boundary === 'administrative' && r.properties.name && /Polygon/.test(r.geometry.type) && /^CM/.test(r.properties['ISO3166-2'] ?? 'CM'))
  .map((r) => ({ n: (r.properties['name:fr'] ?? r.properties.name).replace(/^R[ée]gion d(e l[a’']|u|e) ?/i, ''), g: r.geometry }));
console.log('bruts', bruts.length, 'villes', villes.length, 'régions', regions.map((r) => r.n).join(', '));

const rad = Math.PI / 180;
const km = (a, o, a2, o2) => { const x = Math.sin(((a2 - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(a2 * rad) * Math.sin(((o2 - o) * rad) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const norme = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
// h hôpital, m maternité ou sage-femme, c centre de santé ou clinique, d cabinet
const type = (t) => (t.amenity === 'hospital' || t.healthcare === 'hospital' ? 'h' : /midwife|birth/.test(t.healthcare ?? '') || /maternit/i.test(t.name) ? 'm' : t.amenity === 'doctors' || t.healthcare === 'doctor' ? 'd' : 'c');
// numéros camerounais seulement : 9 chiffres commençant par 6 ou 2
const tel = (t) => { for (const x of (t.phone ?? t['contact:phone'] ?? t['contact:mobile'] ?? '').split(/[;,/]/)) { const n = x.replace(/\D/g, '').replace(/^(00)?237/, ''); if (/^[62]\d{8}$/.test(n)) return '+237' + n; } return ''; };
const l = [];
for (const e of bruts) {
  const t = e.properties, m = milieu(e.geometry), a = m?.[1], o = m?.[0], n = (t['name:fr'] ?? t.name ?? '').replace(/\s+/g, ' ').trim();
  if (n.length < 3 || a === undefined || t.disused || t['disused:amenity'] || t.abandoned || t.veterinary) continue;
  if (l.some((x) => norme(x[0]) === norme(n) && km(x[2], x[3], a, o) < 0.4)) continue;
  const v = villes.map((x) => ({ n: x.n, d: km(x.a, x.o, a, o) })).sort((x, y) => x.d - y.d)[0];
  l.push([n.slice(0, 80), type({ ...t, name: n }), +a.toFixed(4), +o.toFixed(4), tel(t), t['addr:city'] ?? (v && v.d < 40 ? v.n : ''), regions.findIndex((r) => dans(o, a, r.g))]);
}
l.sort((x, y) => x[6] - y[6] || x[5].localeCompare(y[5]) || x[0].localeCompare(y[0]));
if (l.length < 300) throw new Error(`Seulement ${l.length} centres : liste refusée, l'ancienne est gardée`);
fs.writeFileSync('src/content/donnees/centres.json', JSON.stringify({ maj: new Date().toISOString().slice(0, 10), source: '© les contributeurs d’OpenStreetMap (ODbL)', regions: regions.map((r) => r.n), centres: l }).replace(/\],\[/g, '],\n['));
console.log('gardés', l.length, 'avec téléphone', l.filter((x) => x[4]).length, 'sans région', l.filter((x) => x[6] < 0).length);
