import { getAnalysis, getHistorique, getPregnancy, getState, subscribe } from '../data/store';
import { cyclesUtiles } from '../domain/cycle';
import { nomMethode } from '../domain/contraception';
import { shareReport } from '../data/report';
import { askConfirm } from '../components/prompt';
import { showToast } from '../components/toast';
import { iso, today } from '../data/dates';
import { parse } from '../data/dates';
import { gap, mediane } from '../domain/periods';
import { byText, intercept, setShown, txt, type Behavior } from './dom';

const ABR = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

/** Courbe simple : un point par jour noté, la dernière mesure du jour, sur 40 jours. Rien ne s'affiche avec moins de 3 points. */
function courbe(zone: HTMLElement, tout: { date: string; v: number }[]) {
  const t = iso(today()), pts = [...new Map(tout.filter((p) => gap(t, p.date) < 40 && p.v > 30).map((p) => [p.date, p])).values()].sort((a, b) => a.date.localeCompare(b.date));
  zone.replaceChildren(); if (pts.length < 3) return;
  const lo = Math.min(36, ...pts.map((p) => p.v)) - 0.1, hi = Math.max(37.2, ...pts.map((p) => p.v)) + 0.1, n = Math.max(1, gap(pts.at(-1)!.date, pts[0].date));
  const x = (d: string) => 40 + (gap(d, pts[0].date) / n) * 270, y = (v: number) => 12 + ((hi - v) / (hi - lo)) * 96, r = (k: number) => k.toFixed(1), f = (v: number) => v.toFixed(1).replace('.', ',');
  const h = document.createElement('h2'); h.textContent = 'Températures notées'; h.style.cssText = "margin:6px 0 0;font-family:'Baloo 2',sans-serif;font-weight:800;font-size:18px";
  const b = document.createElement('div'); b.style.cssText = 'background:#FFFFFF;border-radius:24px;padding:10px';
  const ech = [Math.ceil(lo * 2) / 2, Math.floor(hi * 2) / 2].filter((v, i, a) => a.indexOf(v) === i);
  b.innerHTML = `<svg viewBox="0 0 330 134" width="100%" role="img" aria-label="${pts.length} températures notées, de ${f(Math.min(...pts.map((p) => p.v)))} à ${f(Math.max(...pts.map((p) => p.v)))} degrés">${ech.map((v) => `<path d="M40 ${r(y(v))}H312" stroke="#E6DFCF" stroke-width="1"/><text x="4" y="${r(y(v) + 4)}" font-size="12" fill="#365766" font-family="Nunito">${f(v)}</text>`).join('')}<path d="M${pts.map((p) => `${r(x(p.date))} ${r(y(p.v))}`).join('L')}" fill="none" stroke="#365766" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p) => `<circle cx="${r(x(p.date))}" cy="${r(y(p.v))}" r="4" fill="#EA6122"/>`).join('')}${[pts[0], pts.at(-1)!].map((p, i) => `<text x="${i ? 312 : 40}" y="130" text-anchor="${i ? 'end' : 'start'}" font-size="12" fill="#365766" font-family="Nunito">${p.date.slice(8, 10)}/${p.date.slice(5, 7)}</text>`).join('')}</svg>`;
  zone.append(h, b);
}

/** Tendances calculées sur les règles et symptômes notés. Moins de 2 cycles : message « pas assez de cycles ». */
const Analyses: Behavior = (root) => {
  const sub = byText(root, 'span,p,div', /^Sur vos \d+ derniers cycles\.$/)[0];
  const vals = [...root.querySelectorAll<HTMLElement>('span')].filter((s) => s.style.fontSize === '24px' && s.children.length === 0);
  const h2s = [...root.querySelectorAll('h2')];
  const hBars = h2s.find((h) => txt(h) === 'Durée des cycles')!;
  const bars = hBars.nextElementSibling as HTMLElement;
  const legend = bars.nextElementSibling as HTMLElement;
  const hSym = h2s.find((h) => /Avant vos règles/.test(h.textContent ?? ''))!;
  const chips = hSym.nextElementSibling as HTMLElement;
  const rowTpl = bars.firstElementChild!.cloneNode(true) as HTMLElement;
  const note = document.createElement('p');
  note.style.cssText = 'margin:0;font-size:14px;line-height:1.5';
  hBars.before(note);
  const chipNodes = [...chips.children] as HTMLElement[];
  const chipTpl = chipNodes.map((c) => c.cloneNode(true) as HTMLElement);

  // [NOUVEAU] courbe des températures notées ce dernier mois (projet de bébé, ou fièvre)
  const zone = document.createElement('div'); zone.dataset.nv = '1'; zone.style.cssText = 'display:flex;flex-direction:column;gap:8px;flex-shrink:0'; chips.after(zone);
  const render = () => {
    const st = getState();
    courbe(zone, st.entries.filter((e) => e.kind === 'temperature').map((e) => ({ date: e.date, v: Number(e.detail.replace(',', '.').replace(/[^\d.]/g, '')) })));
    const an = getAnalysis(st);
    const ps = getHistorique(st).periodes.filter((p) => p.nature === 'regles');
    // cycles entre deux débuts de règles, jamais à cheval sur une grossesse (écart absent), sans les mois qui semblent oubliés
    const tous = ps.flatMap((p, i) => (p.ecart === null || !i ? [] : [{ start: ps[i - 1].start, len: p.ecart, per: gap(ps[i - 1].end, ps[i - 1].start) + 1 }]));
    const utiles = cyclesUtiles(tous.map((r) => r.len)).cycles;
    const rows = tous.filter((r) => utiles.includes(r.len)).slice(-5);
    const enough = rows.length >= 2;
    note.style.display = enough ? 'none' : 'block';
    for (const el of [bars, legend, hSym, chips]) setShown(el, enough);
    if (!enough) {
      if (sub) sub.textContent = 'Pas encore assez de cycles.';
      vals[0].textContent = '—'; vals[1].textContent = '—'; vals[2].textContent = '—';
      note.textContent = 'Il faut au moins 3 débuts de règles notés pour voir vos tendances. Notez vos règles à chaque cycle : les chiffres apparaîtront ici.';
      return;
    }
    if (sub) sub.textContent = `Sur vos ${rows.length} derniers cycles.`;
    const lens = rows.map((r) => r.len);
    vals[0].textContent = `${mediane(utiles)} j`;
    // même durée que celle utilisée pour les prévisions ; « — » tant qu'aucune série complète n'est notée
    vals[1].textContent = an.periodIsDefault ? '—' : `${an.periodLength} j`;
    vals[2].textContent = `± ${Math.round((Math.max(...lens) - Math.min(...lens)) / 2)} j`;
    const max = Math.max(...lens);
    bars.innerHTML = '';
    for (const r of rows) {
      const row = rowTpl.cloneNode(true) as HTMLElement;
      const sp = row.children;
      sp[0].textContent = ABR[parse(r.start).getMonth()];
      const [a, b] = (sp[1] as HTMLElement).children as unknown as HTMLElement[];
      a.style.width = `${(r.per / max) * 94}%`; b.style.width = `${((r.len - r.per) / max) * 94}%`;
      sp[2].textContent = `${r.len} j`;
      bars.appendChild(row);
    }
    // symptômes notés dans les 5 jours avant des règles
    const count = new Map<string, number>();
    for (const p of ps.slice(1)) for (const e of st.entries.filter((x) => x.kind === 'symptomes')) {
      const d = gap(p.start, e.date);
      if (d >= 1 && d <= 5) for (const n of e.detail.split('·')[0].split(',')) { const k = n.trim(); if (k) count.set(k, (count.get(k) ?? 0) + 1); }
    }
    const top = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    setShown(hSym, top.length > 0); setShown(chips, top.length > 0);
    chips.innerHTML = '';
    top.forEach(([name], i) => {
      const c = chipTpl[i].cloneNode(true) as HTMLElement;
      c.lastChild!.textContent = name;
      chips.appendChild(c);
    });
  };
  // rapport pour le médecin : PDF fabriqué sur le téléphone, partagé par vous
  const rep = byText(root, 'a', /^Rapport pour mon médecin/)[0];
  const off = rep ? intercept(rep, async () => {
    const ok = await askConfirm({ title: 'Créer le rapport ?', text: 'Le PDF n’est pas chiffré : toute personne qui l’ouvre peut lire ces informations. Vous choisissez à qui l’envoyer.', ok: 'Créer le PDF' });
    if (!ok) return;
    const st = getState();
    const ps = getHistorique(st).periodes;
    const of = (k: string) => st.entries.filter((e) => e.kind === k).map((e) => ({ date: e.date, detail: e.detail }));
    try { await shareReport({ today: iso(today()), analysis: getAnalysis(st), periods: ps.filter((p) => p.nature === 'regles'), bleedings: [...ps.filter((p) => p.nature !== 'regles').map((p) => ({ date: p.start, detail: 'Saignement entre les règles' })), ...st.entries.filter((e) => e.kind === 'saignement').map((e) => ({ date: e.date, detail: e.detail ? `${e.label} · ${e.detail}` : e.label }))].sort((a, b) => a.date.localeCompare(b.date)), contraception: st.contraception ? nomMethode(st.contraception.methode) : null, symptoms: of('symptomes'), moods: of('humeur'), mesures: st.mesuresMere, mouvements: st.mouvements, soins: st.soinsMere, temperatures: of('temperature'), pregnancyWeek: getPregnancy(st)?.weeks ?? null }); showToast('Rapport prêt'); } catch { showToast('Le rapport n’a pas pu être créé'); }
  }) : undefined;
  render();
  const un = subscribe(render);
  return () => { un(); off?.(); zone.remove(); };
};

export const analyses: Record<string, Behavior> = { Analyses };
