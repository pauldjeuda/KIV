import { getAnalysis, getState, setState, subscribe } from '../data/store';
import { addDays, iso, longDate, mondayOf, parse, today } from '../data/dates';
import { cycleDayOf, phaseOf } from '../domain/cycle';
import { resetChosenDate } from './saisie';
import { voirArticle } from './explorer';
import { all, byText, intercept, type Behavior, txt } from './dom';

const KIND: Record<string, string> = { regles: 'Règles', symptomes: 'Symptômes', humeur: 'Humeur', note: 'Note' };

const Accueil: Behavior = (root, { router }) => {
  // bande de la semaine
  const blocks = all(root, 'div').filter((d) => d.style.width === '44px' && d.children.length === 3 && d.querySelector('span[aria-hidden]'));
  const onB = blocks.find((b) => b.style.background.includes('rgb(18, 31, 73)') || b.style.background === '#121F49') ?? blocks[5];
  const offB = blocks.find((b) => b !== onB)!;
  const cs = { onBg: onB?.style.background, onColor: onB?.style.color, offBg: offB?.style.background, offColor: offB?.style.color, dotOn: (onB?.lastElementChild as HTMLElement | undefined)?.style.background };

  const jour = byText(root, 'span', /^JOUR \d+ DU CYCLE$/i)[0];
  const box = jour?.parentElement as HTMLElement;
  const card = box?.parentElement as HTMLElement | undefined;

  // boutons de l'en-tête et raccourcis (cachés dans la maquette) reliés à leur écran
  const offs: (() => void)[] = [];
  const link = (el: Element | null | undefined, path: string) => { if (el) offs.push(intercept(el, () => { resetChosenDate(); router.push(path, 'forward'); })); };
  link(root.querySelector('button[aria-label="Aide et urgence"]'), '/aide');
  link(root.querySelector('button[aria-label="Notifications"]'), '/tabs/moi/rappels');
  const short: Record<string, string> = { Humeur: '/saisie/humeur', Douleur: '/saisie/symptomes', Sommeil: '/saisie/humeur', Énergie: '/saisie/humeur', Autre: '/saisie' };
  for (const b of all(root, 'button')) if (short[txt(b)]) link(b, short[txt(b)]);

  // les cinq cartes « À lire » ouvrent l'article correspondant
  const LIRE: [RegExp, string][] = [[/^Mieux dormir/, 'sommeil'], [/^Bien manger/, 'fer'], [/^Respirer/, 'respiration'], [/^Douleurs de règles/, 'regles-douleurs'], [/^Le folong/, 'folong']];
  for (const a of all(root, 'a')) { const m = LIRE.find(([re]) => re.test(txt(a))); if (m) offs.push(intercept(a, () => voirArticle(router, m[1]))); }

  // choix « Après une perte » à l'introduction : le parcours s'ouvre au premier accueil
  if (getState().ouvrirPerte) { setState({ ouvrirPerte: false }); window.setTimeout(() => router.push('/perte', 'forward'), 300); }
  const render = () => {
    const st = getState();
    const mon = mondayOf(today());
    const ti = (today().getDay() + 6) % 7;
    blocks.forEach((b, i) => {
      (b.children[1] as HTMLElement).textContent = String(addDays(mon, i).getDate());
      b.style.background = i === ti ? cs.onBg : cs.offBg; b.style.color = i === ti ? cs.onColor : cs.offColor;
      (b.lastElementChild as HTMLElement).style.background = i === ti ? cs.dotOn ?? '#EA6122' : 'transparent';
    });
    const an = getAnalysis(st);
    const texts = [...root.querySelectorAll('svg text')];
    const ringLabel = texts.find((t) => /^Règles dans|^Prochaines règles|^Règles en retard/.test(t.textContent ?? ''));
    const ringValue = texts.find((t) => /jours?$|^—$/.test(t.textContent ?? ''));
    const ringNote = texts.find((t) => /^estimation$|^notez vos règles$|^de retard$/.test(t.textContent ?? ''));
    const set = (el: Element | undefined, v: string) => { if (el) el.textContent = v; };
    const card3 = (a: string, b2: string, c: string) => { if (jour) { jour.textContent = a; (box.children[1] as HTMLElement).textContent = b2; (box.children[2] as HTMLElement).textContent = c; } };
    const pl = (n: number) => `${n} ${n > 1 ? 'jours' : 'jour'}`;
    const d = an.lastStart ? cycleDayOf(an, iso(today())) : null;
    if (!an.lastStart || d === null) {
      // aucune règle notée : pas de prévision, pas de chiffre d'exemple
      set(ringLabel, 'Prochaines règles'); set(ringValue, '—'); set(ringNote, 'notez vos règles');
      card3('VOTRE CYCLE', 'Pas encore de prévision', 'Notez le premier jour de vos dernières règles.');
    } else if (an.delayDays > 0) {
      set(ringLabel, 'Règles en retard'); set(ringValue, pl(an.delayDays)); set(ringNote, 'de retard');
      card3(`JOUR ${d} DU CYCLE`, `Retard de ${pl(an.delayDays)}`,
        an.consultAdvice ? 'Le retard dépasse 7 jours : vous pouvez en parler à un professionnel de santé.' : 'Un retard peut avoir plusieurs causes. Les dates restent des estimations.');
    } else {
      const ph = phaseOf(an, d);
      set(ringLabel, 'Règles dans'); set(ringValue, pl(an.daysUntilNext ?? 0)); set(ringNote, an.isDefault ? 'estimation (28 j)' : 'estimation');
      card3(`JOUR ${d} DU CYCLE`, ph.nom, an.missingHint ? 'Des règles ont-elles été oubliées ? Vous pouvez les ajouter dans le calendrier.' : ph.texte);
    }
    // dernière saisie, juste sous le bouton principal
    root.querySelectorAll('[data-saisie]').forEach((e) => e.remove());
    const last = st.entries.filter((e) => e.kind !== 'intimite').at(-1);
    if (last && card) {
      const c = card.cloneNode(false) as HTMLElement;
      c.setAttribute('data-saisie', '1');
      c.style.background = '#D6EBFC';
      c.innerHTML = `<span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;font-weight:800;color:#365766">VOTRE DERNIÈRE SAISIE</span><span style="font-family:'Baloo 2',sans-serif;font-weight:800;font-size:18px;line-height:1.15">${KIND[last.kind]}</span><span data-detail style="font-size:13px;line-height:1.4"></span></span>`;
      // texte écrit par la personne : jamais interprété comme du HTML
      c.querySelector('[data-detail]')!.textContent = last.detail || longDate(parse(last.date));
      card.before(c);
    }
  };
  render();
  const un = subscribe(render);
  return () => { un(); offs.forEach((f) => f()); };
};

export const accueil: Record<string, Behavior> = { Accueil };
