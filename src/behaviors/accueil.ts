import { getState, lastPeriodStart, subscribe } from '../data/store';
import { addDays, diffDays, mondayOf, today } from '../data/dates';
import { cycleDay, nextPeriod, phase } from '../data/cycle';
import { all, byText, intercept, type Behavior, txt } from './dom';

const KIND: Record<string, string> = { regles: 'Règles', symptomes: 'Symptômes', humeur: 'Humeur', note: 'Note' };

const Accueil: Behavior = (root, { router }) => {
  // bande de la semaine
  const blocks = all(root, 'div').filter((d) => d.style.width === '44px' && d.children.length === 3 && d.querySelector('span[aria-hidden]'));
  const onB = blocks.find((b) => b.style.background.includes('rgb(18, 31, 73)') || b.style.background === '#121F49') ?? blocks[5];
  const offB = blocks.find((b) => b !== onB)!;
  const cs = { onBg: onB?.style.background, onColor: onB?.style.color, offBg: offB?.style.background, offColor: offB?.style.color, dotOn: (onB?.lastElementChild as HTMLElement | undefined)?.style.background };
  const mon = mondayOf(today());
  const ti = (today().getDay() + 6) % 7;

  const jour = byText(root, 'span', /^JOUR \d+ DU CYCLE$/i)[0];
  const box = jour?.parentElement as HTMLElement;
  const card = box?.parentElement as HTMLElement | undefined;

  // boutons de l'en-tête et raccourcis (cachés dans la maquette) reliés à leur écran
  const offs: (() => void)[] = [];
  const link = (el: Element | null | undefined, path: string) => { if (el) offs.push(intercept(el, () => router.push(path, 'forward'))); };
  link(root.querySelector('button[aria-label="Aide et urgence"]'), '/aide');
  link(root.querySelector('button[aria-label="Notifications"]'), '/tabs/moi/rappels');
  const short: Record<string, string> = { Humeur: '/saisie/humeur', Douleur: '/saisie/symptomes', Sommeil: '/saisie/humeur', Énergie: '/saisie/humeur', Autre: '/saisie' };
  for (const b of all(root, 'button')) if (short[txt(b)]) link(b, short[txt(b)]);

  const render = () => {
    const st = getState();
    blocks.forEach((b, i) => {
      (b.children[1] as HTMLElement).textContent = String(addDays(mon, i).getDate());
      b.style.background = i === ti ? cs.onBg : cs.offBg; b.style.color = i === ti ? cs.onColor : cs.offColor;
      (b.lastElementChild as HTMLElement).style.background = i === ti ? cs.dotOn ?? '#EA6122' : 'transparent';
    });
    const start = lastPeriodStart(st);
    const texts = [...root.querySelectorAll('svg text')];
    const ringLabel = texts.find((t) => /^Règles dans|^Prochaines règles/.test(t.textContent ?? ''));
    const ringValue = texts.find((t) => /jours?$|^—$/.test(t.textContent ?? ''));
    const ringNote = texts.find((t) => /^estimation$|^notez vos règles$/.test(t.textContent ?? ''));
    if (start) {
      const d = cycleDay(start), n = diffDays(nextPeriod(start), today()), ph = phase(d);
      if (ringLabel) ringLabel.textContent = 'Règles dans';
      if (ringValue) ringValue.textContent = `${n} ${n > 1 ? 'jours' : 'jour'}`;
      if (ringNote) ringNote.textContent = 'estimation';
      if (jour) { jour.textContent = `JOUR ${d} DU CYCLE`; (box.children[1] as HTMLElement).textContent = ph.nom; (box.children[2] as HTMLElement).textContent = ph.texte; }
    } else {
      // aucune règle notée : pas de prévision, pas de chiffre d'exemple
      if (ringLabel) ringLabel.textContent = 'Prochaines règles';
      if (ringValue) ringValue.textContent = '—';
      if (ringNote) ringNote.textContent = 'notez vos règles';
      if (jour) { jour.textContent = 'VOTRE CYCLE'; (box.children[1] as HTMLElement).textContent = 'Pas encore de prévision'; (box.children[2] as HTMLElement).textContent = 'Notez le premier jour de vos dernières règles.'; }
    }
    // dernière saisie, juste sous le bouton principal
    root.querySelectorAll('[data-saisie]').forEach((e) => e.remove());
    const last = st.entries.at(-1);
    if (last && card) {
      const c = card.cloneNode(false) as HTMLElement;
      c.setAttribute('data-saisie', '1');
      c.style.background = '#D6EBFC';
      c.innerHTML = `<span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;font-weight:800;color:#365766">VOTRE DERNIÈRE SAISIE</span><span style="font-family:'Baloo 2',sans-serif;font-weight:800;font-size:18px;line-height:1.15">${KIND[last.kind]}</span><span style="font-size:13px;line-height:1.4">${last.detail || last.label}</span></span>`;
      card.before(c);
    }
  };
  render();
  const un = subscribe(render);
  return () => { un(); offs.forEach((f) => f()); };
};

export const accueil: Record<string, Behavior> = { Accueil };
