import { addEntries, editEntry, getAnalysis, getHistorique, getState, removeEntry, subscribe, visibleEntries } from '../data/store';
import { askText } from '../components/prompt';
import { showToast } from '../components/toast';
import { cap, iso, longDate, MOIS, today } from '../data/dates';
import { cycleDayOf, dayKind } from '../domain/cycle';
import { repondreNature } from './situations';
import { all, byText, intercept, type Behavior } from './dom';

const KIND_LABEL: Record<string, string> = { regles: 'Règles', symptomes: 'Symptômes', humeur: 'Humeur', note: 'Note', intimite: 'Intimité', test: 'Test d’ovulation', temperature: 'Température' };

const resume = (e: { kind: string; label: string; detail: string }, entre = false) => {
  const nom = e.kind === 'saignement' ? e.label : entre ? 'Saignement entre les règles' : KIND_LABEL[e.kind];
  return e.detail ? `${nom} : ${e.detail}` : nom;
};

const Calendrier: Behavior = (root, { router }) => {
  const grids = all(root, 'div').filter((d) => d.style.display === 'grid' && d.style.gridTemplateColumns.includes('repeat(7'));
  const grid = grids[1];
  const h1 = root.querySelector('h1')?.parentElement; if (h1) { h1.style.flexWrap = 'wrap'; h1.style.rowGap = '8px'; }
  const title = root.querySelector('h2')!;
  const prev = root.querySelector<HTMLElement>('button[aria-label="Mois précédent"]')!;
  const next = root.querySelector<HTMLElement>('button[aria-label="Mois suivant"]')!;
  const cell = (label: string) => grid.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!.style.cssText;
  const css = { plain: cell('8 décembre'), fertile: cell('1 décembre'), ovul: cell('6 décembre'), today: cell('12 décembre'), prevues: cell('20 décembre') };
  const pill = byText(root, 'span', /· Jour \d+/).find((x) => x.children.length === 0)?.parentElement?.parentElement as HTMLElement | undefined;
  const [l1, l2] = pill ? ([...pill.querySelectorAll('span')] as HTMLElement[]).filter((s) => s.children.length === 0) : [];
  // [NOUVEAU] liste des saisies du jour choisi : modifier (notes) et supprimer
  const list = document.createElement('div');
  list.dataset.nv = '1';
  list.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:10px';
  pill?.after(list);
  let view = new Date(today().getFullYear(), today().getMonth(), 1);
  let selected = today();

  // les saisies d'intimité restent discrètes : ni point sur le jour, ni résumé ; elles se voient seulement dans la liste du jour choisi
  const entriesOn = (key: string) => getState().entries.filter((e) => e.date === key && e.kind !== 'intimite');
  const listOn = (key: string) => visibleEntries().filter((e) => e.date === key);
  const render = () => {
    const st = getState();
    const an = getAnalysis(st);
    // un saignement entre les règles garde son point, mais n'est pas coloré comme des règles
    const ps = getHistorique(st).periodes;
    const autres = new Set(ps.filter((p) => p.nature !== 'regles').flatMap((p) => p.days.map((d) => d.date)));
    const noted = new Set(st.entries.filter((e) => e.kind === 'regles' && !autres.has(e.date)).map((e) => e.date));
    title.textContent = `${cap(MOIS[view.getMonth()])} ${view.getFullYear()}`;
    prev.setAttribute('aria-label', 'Mois précédent');
    grid.innerHTML = '';
    const first = (view.getDay() + 6) % 7;
    for (let i = 0; i < first; i++) grid.appendChild(document.createElement('span'));
    const n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let d = 1; d <= n; d++) {
      const date = new Date(view.getFullYear(), view.getMonth(), d), key = iso(date);
      const k = dayKind(an, key, noted, iso(today()));
      const b = document.createElement('button');
      b.textContent = String(d);
      b.setAttribute('aria-label', `${d} ${MOIS[view.getMonth()]}`);
      const isToday = key === iso(today());
      b.style.cssText = isToday ? css.today : k === 'notees' ? css.fertile : k === 'prevues' ? css.prevues : k === 'ovulation' ? css.ovul : k === 'fertile' ? css.fertile : css.plain;
      if (k === 'notees') { b.style.background = '#EA6122'; b.style.color = '#FFFFFF'; }
      if (key === iso(selected) && !isToday) b.style.outline = '2px solid #121F49';
      if (entriesOn(key).length) {
        b.style.position = 'relative';
        const dot = document.createElement('span');
        dot.style.cssText = `position:absolute;left:50%;bottom:4px;margin-left:-2px;width:4px;height:4px;border-radius:2px;background:${isToday || k === 'notees' ? '#FFFFFF' : '#EA6122'}`;
        b.appendChild(dot);
      }
      b.onclick = () => { selected = date; render(); };
      grid.appendChild(b);
    }
    // carte du jour choisi
    if (l1 && l2) {
      const cd = cycleDayOf(an, iso(selected));
      l1.textContent = `${longDate(selected)}${cd ? ` · Jour ${cd}` : ''}`;
      const es = entriesOn(iso(selected));
      list.innerHTML = '';
      for (const e of listOn(iso(selected))) {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:8px;background:#fff;border-radius:16px;padding:8px 8px 8px 14px;font-size:13px;line-height:1.35';
        const t = document.createElement('span'); t.style.flex = '1'; t.textContent = resume(e, e.kind === 'regles' && autres.has(e.date));
        row.appendChild(t);
        const mk = (label: string, fn: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'border:0;background:#FEFAEF;border-radius:14px;min-height:44px;padding:0 12px;font-weight:800;font-size:13px;color:#121F49'; b.onclick = fn; row.appendChild(b); };
        if (e.kind === 'note') mk('Modifier', async () => { const v = await askText({ title: 'Modifier', initial: e.detail }); if (v) editEntry(e.id, { detail: v }); });
        const groupe = e.kind === 'regles' ? ps.find((p) => p.days.some((d) => d.date === e.date)) : undefined;
        if (groupe && groupe.ecart !== null) {
          if (groupe.nature === 'regles') mk('Pas des règles', () => repondreNature(groupe.days.map((d) => d.date), 'entre'));
          else mk('Mes règles', () => repondreNature(groupe.days.map((d) => d.date), 'regles'));
        }
        mk('Supprimer', () => {
          const copy = { date: e.date, kind: e.kind, label: e.label, detail: e.detail, flux: e.flux };
          removeEntry(e.id);
          showToast('Saisie supprimée', { label: 'Annuler', run: () => addEntries([copy]) });
        });
        list.appendChild(row);
      }
      l2.textContent = es.length ? es.map((e) => resume(e, e.kind === 'regles' && autres.has(e.date))).join(' · ').slice(0, 90) : 'Aucune saisie ce jour-là';
    }
  };
  render();
  const offs = [subscribe(render)];
  offs.push(intercept(prev, () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); }));
  offs.push(intercept(next, () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); }));
  void router;
  return () => { offs.forEach((f) => f()); list.remove(); };
};

export const calendrier: Record<string, Behavior> = { Calendrier };
