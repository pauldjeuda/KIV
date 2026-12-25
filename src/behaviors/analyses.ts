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

  const render = () => {
    const st = getState();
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
    try { await shareReport({ today: iso(today()), analysis: getAnalysis(st), periods: ps.filter((p) => p.nature === 'regles'), bleedings: [...ps.filter((p) => p.nature !== 'regles').map((p) => ({ date: p.start, detail: 'Saignement entre les règles' })), ...st.entries.filter((e) => e.kind === 'saignement').map((e) => ({ date: e.date, detail: e.detail ? `${e.label} · ${e.detail}` : e.label }))].sort((a, b) => a.date.localeCompare(b.date)), contraception: st.contraception ? nomMethode(st.contraception.methode) : null, symptoms: of('symptomes'), moods: of('humeur'), pregnancyWeek: getPregnancy(st)?.weeks ?? null }); showToast('Rapport prêt'); } catch { showToast('Le rapport n’a pas pu être créé'); }
  }) : undefined;
  render();
  const un = subscribe(render);
  return () => { un(); off?.(); };
};

export const analyses: Record<string, Behavior> = { Analyses };
