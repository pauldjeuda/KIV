// Cherche les éléments hors écran qu'aucun défilement ne permet d'atteindre. Usage : node scripts/overflow.mjs <largeur> <hauteur> <Noms...>
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || 'playwright');
const [W, H, ...names] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: +W, height: +H } })).newPage();
const REAL = { Accueil: '/tabs/accueil', Calendrier: '/tabs/calendrier', Explorer: '/tabs/explorer', Profil: '/tabs/moi', Vide: '/tabs/etat/vide', Chargement: '/tabs/etat/chargement' };
for (const n of names) {
  await page.goto(`http://127.0.0.1:5173${REAL[n] ?? '/demo/' + n}`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const res = await page.evaluate(() => {
    const body = document.querySelector('.kiva-body');
    if (!body) return { err: 'pas de page' };
    const vh = window.innerHeight, vw = window.innerWidth;
    const bad = [];
    const scrollable = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e); if (/(auto|scroll)/.test(o.overflowY) && e.scrollHeight > e.clientHeight + 1) return true; } return false; };
    for (const el of body.querySelectorAll('a,button,h1,h2,p,label,input,textarea')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (getComputedStyle(el).display === 'none') continue;
      // éléments dans une zone défilable horizontalement : ignorés pour la largeur
      const hs = (() => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e); if (/(auto|scroll)/.test(o.overflowX) && e.scrollWidth > e.clientWidth + 1) return true; } return false; })();
      if (r.bottom > vh + 2 && !scrollable(el)) bad.push(`bas:${(el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 28)}`);
      if ((r.right > vw + 2 || r.left < -2) && !hs) bad.push(`côté:${(el.textContent || el.tagName).trim().slice(0, 28)}`);
    }
    return { bad: [...new Set(bad)].slice(0, 6) };
  });
  console.log(n.padEnd(14), res.err ?? (res.bad.length ? 'PROBLÈME ' + res.bad.join(' | ') : 'ok'));
}
await browser.close();
