// Fabrique les deux pages web demandées par les magasins, à partir du texte de l'application. Usage : node scripts/site.mjs
import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['src/content/politique.ts'], bundle: true, format: 'esm', write: false });
const { POLITIQUE, POLITIQUE_DATE } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const page = (titre, corps) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titre} · Kiva</title>
<style>body{margin:0;background:#FEFAEF;color:#121F49;font:17px/1.6 system-ui,sans-serif}main{max-width:680px;margin:0 auto;padding:32px 20px 64px}h1{font-size:30px;line-height:1.2}h2{font-size:20px;margin:28px 0 4px}p,ol{margin:0 0 8px}.note{background:#FFEBC7;border-radius:20px;padding:14px 18px}</style></head>
<body><main><h1>${titre}</h1>${corps}</main></body></html>
`;
const contact = '<h2>Nous contacter</h2><p>[À COMPLÉTER : nom du responsable, adresse et e-mail]</p>';
fs.writeFileSync('site/confidentialite.html', page('Politique de confidentialité', `<p class="note">Projet de texte, à faire relire par un juriste avant la publication.</p><p>Application Kiva. Mise à jour le ${POLITIQUE_DATE}.</p>${POLITIQUE.map((s) => `<h2>${s.h}</h2><p>${s.p}</p>`).join('')}${contact}`));
fs.writeFileSync('site/supprimer-compte.html', page('Supprimer votre compte Kiva', `<p>Le plus rapide est de le faire dans l’application : Moi, Confidentialité, « Supprimer mon compte ». Le compte, la copie chiffrée en ligne et les données du téléphone sont effacés tout de suite.</p><h2>Si vous n’avez plus l’application</h2><p>Écrivez-nous depuis l’adresse e-mail de votre compte, avec l’objet « Supprimer mon compte Kiva ». Nous supprimons le compte et la copie en ligne, puis nous vous le confirmons.</p><h2>Ce qui est supprimé</h2><p>L’adresse e-mail, le nom et la photo du compte, et la copie chiffrée. Rien n’est gardé.</p>${contact}`));
