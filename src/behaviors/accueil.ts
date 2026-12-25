import { getAConfirmer, getAnalysis, getPeriodes, getState, setState, subscribe } from '../data/store';
import { addDays, iso, longDate, mondayOf, parse, today } from '../data/dates';
import { gap } from '../domain/periods';
import { jourMois, resumeCycle } from '../domain/resume';
import { nomMethode, preavis } from '../domain/contraception';
import { SUITES_NAISSANCE } from '../domain/seuils';
import { choisirAllaitement, choisirContraception, conseilsConception, fermerGrossesse, finirRegles, noterTestOvulation, questionAbsence, repondreNature } from './situations';
import { askPregnancyDate } from './grossesse';
import { resetChosenDate } from './saisie';
import { voirArticle } from './explorer';
import { all, byText, carte, intercept, type Behavior, txt } from './dom';

const KIND: Record<string, string> = { regles: 'Règles', saignement: 'Saignement', symptomes: 'Symptômes', humeur: 'Humeur', note: 'Note', test: 'Test d’ovulation', temperature: 'Température' };

const suivieAutrement = (b: string | null) => b === 'grossesse' || b === 'naissance' || b === 'perte';

const Accueil: Behavior = (root, { router }) => {
  // bande de la semaine
  const blocks = all(root, 'div').filter((d) => d.style.width === '44px' && d.children.length === 3 && d.querySelector('span[aria-hidden]'));
  const onB = blocks.find((b) => b.style.background.includes('rgb(18, 31, 73)') || b.style.background === '#121F49') ?? blocks[5];
  const offB = blocks.find((b) => b !== onB)!;
  const cs = { onBg: onB?.style.background, onColor: onB?.style.color, offBg: offB?.style.background, offColor: offB?.style.color, dotOn: (onB?.lastElementChild as HTMLElement | undefined)?.style.background };

  const jour = byText(root, 'span', /^JOUR \d+ DU CYCLE$/i)[0];
  const box = jour?.parentElement as HTMLElement;
  const card = box?.parentElement as HTMLElement | undefined;

  // les trois lignes de l'anneau, repérées une seule fois (leur texte change ensuite)
  const texts = [...root.querySelectorAll<SVGTextElement>('svg text')];
  const [ringLabel, ringValue, ringNote] = (['anneau1', 'anneau2', 'anneau3'] as const).map((k, i) => {
    const el = texts.find((t) => t.dataset.k === k) ?? texts.find((t) => [/^Règles dans/, /^\d+ jours?$/, /^estimation$/][i].test(t.textContent ?? ''));
    if (el) el.dataset.k = k;
    return el;
  });
  const anneau = ringLabel?.closest('svg');
  const noterBtn = byText(root, 'a', /^Noter mes règles/)[0];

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
    const an = getAnalysis(st), t = iso(today());
    const set = (el: Element | undefined, v: string) => { if (el) el.textContent = v; };
    const r = resumeCycle(an, t);
    [ringLabel, ringValue, ringNote].forEach((el, i) => set(el, r.anneau[i]));
    // la valeur tient toujours dans l'anneau (140 px) : plus elle est longue, plus elle est petite
    ringValue?.setAttribute('font-size', String(r.anneau[1].length <= 7 ? 40 : r.anneau[1].length <= 9 ? 32 : 24));
    anneau?.setAttribute('aria-label', r.anneau.join(' '));
    if (jour) { jour.textContent = r.carte[0]; (box.children[1] as HTMLElement).textContent = r.carte[1]; const p = box.children[2] as HTMLElement; p.textContent = r.carte[2]; p.style.whiteSpace = 'pre-line'; }
    // questions et gestes du moment : une carte seulement quand elle sert
    root.querySelectorAll('[data-carte]').forEach((e) => e.remove());
    const cartes: HTMLElement[] = [];
    const q = getAConfirmer(st);
    if (an.bloque === 'grossesse') cartes.push(carte({ titre: 'Une grossesse est encore ouverte', texte: 'Dites-nous où vous en êtes pour que les prévisions soient justes.', boutons: [['Répondre', () => { void fermerGrossesse(router); }]] }));
    if (q) cartes.push(carte({ sur: 'UNE QUESTION', titre: `Le ${jourMois(q.start)} : était-ce le début de vos règles ?`, texte: 'Ce saignement est arrivé plus tôt que d’habitude.', boutons: [['Oui, mes règles', () => repondreNature([q.start], 'regles')], ['Non, un autre saignement', () => repondreNature([q.start], 'entre')]] }));
    if (an.etat === 'absence') cartes.push(carte({ sur: 'UNE QUESTION', titre: 'Que s’est-il passé ?', boutons: [['Répondre', () => { void questionAbsence(router); }]] }));
    if (an.longues) cartes.push(carte({ bg: '#FFDAD9', titre: 'Vos règles durent depuis plus de 8 jours', texte: 'Vous pouvez en parler à un professionnel de santé, surtout si le saignement est abondant ou si vous êtes fatiguée.' }));
    const entre = getPeriodes(st).at(-1);
    if (entre?.nature === 'entre' && gap(t, entre.end) <= 3) cartes.push(carte({ titre: 'Saignement entre les règles', texte: 'Il est noté à part et ne change pas vos prévisions. S’il revient, ou s’il arrive après un rapport, parlez-en à un professionnel de santé.', boutons: [['C’étaient mes règles', () => repondreNature([entre.start], 'regles')]] }));
    if (an.enCours && an.lastStart && !an.bloque) cartes.push(carte({ titre: 'Vos règles sont-elles finies ?', boutons: [['Elles sont finies', () => { void finirRegles(an.lastStart!); }]] }));
    const c = st.contraception;
    if (c?.prochain && !suivieAutrement(an.bloque)) {
      const j = gap(c.prochain, t), inj = c.methode === 'injection';
      if (j < 0) cartes.push(carte({ bg: '#FFDAD9', titre: inj ? 'La date de votre injection est passée' : 'La date de remplacement est passée', texte: `Prévue le ${jourMois(c.prochain)}. Contactez votre centre de santé, et utilisez un préservatif en attendant son avis.`, boutons: [['Mettre à jour', () => { void choisirContraception(); }]] }));
      else if (j <= preavis(c.methode) + 4) cartes.push(carte({ titre: inj ? 'Votre prochaine injection' : `${nomMethode(c.methode)} : remplacement`, texte: `Prévu le ${jourMois(c.prochain)}.`, boutons: [['Mettre à jour', () => { void choisirContraception(); }]] }));
    }
    if (an.bloque === 'naissance') cartes.push(carte({ titre: 'Allaitement et retour des règles', texte: `Les saignements des ${SUITES_NAISSANCE / 7} premières semaines ne comptent pas comme des règles.`, boutons: [['En savoir plus', () => { void choisirAllaitement(); }]] }));
    if (st.mode === 'conception' && !an.bloque) {
      const f = an.fertile && an.fertile[1] >= t && an.etat !== 'retard' && an.etat !== 'absence' ? an.fertile : null;
      cartes.push(carte({
        sur: 'VOTRE PROJET', bg: '#D6EBFC', titre: f ? `Jours favorables : du ${jourMois(f[0])} au ${jourMois(f[1])}` : 'Jours favorables',
        texte: f ? (an.parTest ? 'D’après votre test d’ovulation positif. Ces dates restent une estimation.' : 'D’après vos derniers cycles. Ces dates restent une estimation.') : 'Pas d’estimation pour l’instant. Notez au moins 4 débuts de règles, ou un test d’ovulation.',
        boutons: [['Noter un test d’ovulation', () => { void noterTestOvulation(t); }], ['Mon test de grossesse est positif', () => { void askPregnancyDate(); }], ['Conseils', () => { void conseilsConception(); }]],
      }));
    }
    cartes.forEach((x) => card?.before(x));
    if (noterBtn) { const n = [...noterBtn.childNodes].find((x) => x.nodeType === 3); if (n) n.textContent = an.bloque && an.bloque !== 'hormones' ? 'Noter un saignement' : 'Noter mes règles'; }
    // dernière saisie, juste sous le bouton principal
    root.querySelectorAll('[data-saisie]').forEach((e) => e.remove());
    const last = st.entries.filter((e) => e.kind !== 'intimite').at(-1);
    if (last && card) {
      const c = card.cloneNode(false) as HTMLElement;
      c.setAttribute('data-saisie', '1');
      c.style.background = '#D6EBFC';
      c.innerHTML = `<span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;font-weight:800;color:#365766">VOTRE DERNIÈRE SAISIE</span><span style="font-family:'Baloo 2',sans-serif;font-weight:800;font-size:18px;line-height:1.15" data-kind></span><span data-detail style="font-size:13px;line-height:1.4"></span></span>`;
      c.querySelector('[data-kind]')!.textContent = last.kind === 'saignement' ? last.label : KIND[last.kind];
      // texte écrit par la personne : jamais interprété comme du HTML
      c.querySelector('[data-detail]')!.textContent = last.detail || longDate(parse(last.date));
      card.before(c);
    }
  };
  render();
  const un = subscribe(render);
  return () => { un(); root.querySelectorAll('[data-carte]').forEach((e) => e.remove()); offs.forEach((f) => f()); };
};

export const accueil: Record<string, Behavior> = { Accueil };
