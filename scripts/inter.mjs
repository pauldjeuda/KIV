import { JSDOM } from 'jsdom'; import fs from 'fs';
for (const n of process.argv.slice(2)) {
  const d = new JSDOM(fs.readFileSync(`design/ecrans/${n}.html`, 'utf8')).window.document;
  console.log('=== ' + n);
  d.querySelectorAll('a,button,input,textarea,label').forEach((e, i) => {
    const t = e.textContent.trim().replace(/\s+/g, ' ').slice(0, 50);
    console.log(i, e.localName, e.getAttribute('href') || '', e.getAttribute('type') || '', e.hasAttribute('checked') ? 'CHECKED' : '', e.getAttribute('aria-label') || '', e.getAttribute('aria-pressed') || '', e.getAttribute('placeholder') || '', '|', t);
  });
}
