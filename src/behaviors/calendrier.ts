import { getState, lastPeriodStart, subscribe } from '../data/store';
import { addDays, cap, iso, JOURS, longDate, MOIS, parse, today } from '../data/dates';
import { cycleDay, dayKind } from '../data/cycle';
import { all, byText, intercept, type Behavior } from './dom';

const KIND_LABEL: Record<string, string> = { regles: 'Règles', symptomes: 'Symptômes', humeur: 'Humeur', note: 'Note' };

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
  let view = new Date(today().getFullYear(), today().getMonth(), 1);
  let selected = today();

  const entriesOn = (key: string) => getState().entries.filter((e) => e.date === key);
  const render = () => {
    const st = getState();
    const noted = new Set(st.entries.filter((e) => e.kind === 'regles').map((e) => e.date));
    title.textContent = `${cap(MOIS[view.getMonth()])} ${view.getFullYear()}`;
    prev.setAttribute('aria-label', 'Mois précédent');
    grid.innerHTML = '';
    const first = (view.getDay() + 6) % 7;
    for (let i = 0; i < first; i++) grid.appendChild(document.createElement('span'));
    const n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let d = 1; d <= n; d++) {
      const date = new Date(view.getFullYear(), view.getMonth(), d), key = iso(date);
      const k = dayKind(date, lastPeriodStart(st), noted, key);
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
      const start = lastPeriodStart(st);
      l1.textContent = `${longDate(selected)}${start ? ` · Jour ${cycleDay(start, selected)}` : ''}`;
      const es = entriesOn(iso(selected));
      l2.textContent = es.length ? es.map((e) => `${KIND_LABEL[e.kind]} : ${e.detail || e.label}`).join(' · ').slice(0, 90) : 'Aucune saisie ce jour-là';
    }
  };
  render();
  const offs = [subscribe(render)];
  offs.push(intercept(prev, () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); }));
  offs.push(intercept(next, () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); }));
  void router; void addDays; void parse; void JOURS;
  return () => offs.forEach((f) => f());
};

export const calendrier: Record<string, Behavior> = { Calendrier };
