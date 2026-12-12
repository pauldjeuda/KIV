import { getState, subscribe } from '../data/store';
import { addDays, diffDays, mondayOf, today } from '../data/dates';
import { cycleDay, nextPeriod, phase } from '../data/cycle';
import { all, byText, type Behavior, txt } from './dom';

const KIND: Record<string, string> = { regles: 'Règles', symptomes: 'Symptômes', humeur: 'Humeur', note: 'Note' };

const Accueil: Behavior = (root, { router }) => {
  // bande de la semaine
  const blocks = all(root, 'div').filter((d) => d.style.width === '44px' && d.children.length === 3 && d.querySelector('span[aria-hidden]'));
  const onB = blocks.find((b) => b.style.background.includes('rgb(18, 31, 73)') || b.style.background === '#121F49') ?? blocks[5];
  const offB = blocks.find((b) => b !== onB)!;
  const cs = { onBg: onB?.style.background, onColor: onB?.style.color, offBg: offB?.style.background, offColor: offB?.style.color, dotOn: (onB?.lastElementChild as HTMLElement | undefined)?.style.background };
  const mon = mondayOf(today());
  const ti = (today().getDay() + 6) % 7;

  const render = () => {
    const st = getState();
    blocks.forEach((b, i) => {
      (b.children[1] as HTMLElement).textContent = String(addDays(mon, i).getDate());
      b.style.background = i === ti ? cs.onBg : cs.offBg; b.style.color = i === ti ? cs.onColor : cs.offColor;
      (b.lastElementChild as HTMLElement).style.background = i === ti ? cs.dotOn ?? '#EA6122' : 'transparent';
    });
    if (st.cycleStart) {
      const d = cycleDay(st.cycleStart), n = diffDays(nextPeriod(st.cycleStart), today()), ph = phase(d);
      for (const t of root.querySelectorAll('svg text')) if (/jours?$/.test(t.textContent ?? '')) t.textContent = `${n} ${n > 1 ? 'jours' : 'jour'}`;
      const jour = byText(root, 'span', /^JOUR \d+ DU CYCLE$/i)[0];
      if (jour) {
        jour.textContent = `JOUR ${d} DU CYCLE`;
        const box = jour.parentElement!;
        (box.children[1] as HTMLElement).textContent = ph.nom;
        (box.children[2] as HTMLElement).textContent = ph.texte;
      }
    }
    // dernière saisie, juste sous le bouton principal
    root.querySelectorAll('[data-saisie]').forEach((e) => e.remove());
    const last = st.entries.at(-1);
    const card = byText(root, 'span', /^JOUR \d+ DU CYCLE$/i)[0]?.parentElement?.parentElement;
    if (last && card) {
      const c = card.cloneNode(false) as HTMLElement;
      c.setAttribute('data-saisie', '1');
      c.style.background = '#D6EBFC';
      c.innerHTML = `<span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;font-weight:800;color:#365766">VOTRE DERNIÈRE SAISIE</span><span style="font-family:'Baloo 2',sans-serif;font-weight:800;font-size:18px;line-height:1.15">${KIND[last.kind]}</span><span style="font-size:13px;line-height:1.4">${last.detail || last.label}</span></span>`;
      card.before(c);
    }
  };
  render();
  void router; void txt;
  return subscribe(render);
};

export const accueil: Record<string, Behavior> = { Accueil };
