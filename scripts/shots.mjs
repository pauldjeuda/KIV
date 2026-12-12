// Captures comparatives : maquette (design/ecrans) vs application. Usage : node scripts/shots.mjs <sortie> <largeur> <hauteur> [Noms...]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || 'playwright');
import fs from 'fs';
const [out, W, H, ...names] = process.argv.slice(2);
const w = +W, h = +H;
fs.mkdirSync(out, { recursive: true });
const BASE = 'http://127.0.0.1:5173';
const fonts = `
@font-face{font-family:Nunito;font-weight:500;src:url(${BASE}/node_modules/@fontsource/nunito/files/nunito-latin-500-normal.woff2)}
@font-face{font-family:Nunito;font-weight:700;src:url(${BASE}/node_modules/@fontsource/nunito/files/nunito-latin-700-normal.woff2)}
@font-face{font-family:Nunito;font-weight:800;src:url(${BASE}/node_modules/@fontsource/nunito/files/nunito-latin-800-normal.woff2)}
@font-face{font-family:'Baloo 2';font-weight:700;src:url(${BASE}/node_modules/@fontsource/baloo-2/files/baloo-2-latin-700-normal.woff2)}
@font-face{font-family:'Baloo 2';font-weight:800;src:url(${BASE}/node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2)}`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
for (const n of names) {
  // maquette : posée dans la fenêtre à sa taille d'origine (390 x 844), puis recadrée
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/design/ecrans/${n}.html`, { waitUntil: 'load' });
  await page.addStyleTag({ content: fonts });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${n}.design.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
  await page.setViewportSize({ width: w, height: h });
  const REAL = { Accueil: '/tabs/accueil', Calendrier: '/tabs/calendrier', Explorer: '/tabs/explorer', Profil: '/tabs/moi', Vide: '/tabs/etat/vide', Chargement: '/tabs/etat/chargement' };
  await page.goto(`${BASE}${REAL[n] ?? '/demo/' + n}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${n}.app.png` });
}
console.log('erreurs JS:', errors.length ? errors.slice(0, 5) : 'aucune');
await browser.close();
