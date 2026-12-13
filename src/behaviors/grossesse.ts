import { getPregnancy, getState, setState, subscribe, weekShown, type Rdv } from '../data/store';
import { semaine } from '../content/semaines';
import { monthYear, validDue, validLmp, lmpFromDue } from '../domain/pregnancy';
import { askDate, askInfo, askText } from '../components/prompt';
import { voirArticle } from './explorer';
import { babyIsBorn } from './naissance';
import { showToast } from '../components/toast';
import { iso, today, MOIS, parse } from '../data/dates';
import { all, byText, intercept, setShown, txt, type Behavior } from './dom';

const OFF = (offs: (() => void)[]) => () => offs.forEach((f) => f());
const TRIM = ['', '1er', '2e', '3e'];

/** [NOUVEAU] Saisie des dernières règles, ou du terme prévu. Les dates sont des estimations. */
export async function askPregnancyDate(): Promise<boolean> {
  const t = iso(today());
  const a = await askDate({ title: 'Premier jour de vos dernières règles', text: 'Si vous ne le connaissez pas, vous pouvez donner la date du terme prévue par votre sage-femme.', max: t, alt: 'Je connais le terme' });
  if (a === null) return false;
  if (a === 'alt') {
    const b = await askDate({ title: 'Date du terme prévue', min: iso(new Date(today().getTime() - 14 * 86400000)) });
    if (b === null || b === 'alt') return false;
    if (!validDue(b.value, t)) { showToast('Cette date n’est pas possible pour un terme'); return false; }
    setState({ lmp: lmpFromDue(b.value), mode: 'grossesse', semaineVue: null });
    return true;
  }
  if (!validLmp(a.value, t)) { showToast('Cette date n’est pas possible : choisissez une date passée, de moins de 10 mois'); return false; }
  setState({ lmp: a.value, mode: 'grossesse', semaineVue: null });
  return true;
}

const fmtDate = (d: string) => { const x = parse(d); return `${x.getDate()} ${MOIS[x.getMonth()]}`; };

const Grossesse: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const h1 = root.querySelector('h1')!;
  const sa = h1.querySelector('span');
  const sub = h1.nextElementSibling as HTMLElement;
  const strip = all(root, 'div').find((d) => d.children.length === 7 && [...d.children].every((c) => c.tagName === 'SPAN' && /^\d+$/.test(txt(c))));
  const sizeLine = all(root, 'span').find((s) => /^Environ/.test(txt(s)) && s.querySelector('b'));
  const cards = all(root, 'a').filter((a) => a.querySelectorAll('span span').length >= 2);
  const valCard = cards.find((c) => /^Votre valise/.test(txt(c)));
  const suiviCard = valCard ? undefined : cards[0];
  // style « choisi » / « autre » de la bande des semaines, repris de la maquette
  const sp = strip ? ([...strip.children] as HTMLElement[]) : [];
  const onIdx = Math.max(0, sp.findIndex((c) => c.style.background !== sp[0].style.background));
  const css = sp.length ? { on: sp[onIdx].style.cssText, off: sp[onIdx === 0 ? 1 : 0].style.cssText } : { on: '', off: '' };
  // [NOUVEAU] bouton pour indiquer ou changer la date
  const btn = document.createElement('button');
  btn.type = 'button'; btn.dataset.nv = '1';
  btn.style.cssText = 'border:0;background:#FFFFFF;border-radius:20px;min-height:44px;padding:0 16px;font-family:inherit;font-weight:800;font-size:14px;color:#121F49;align-self:flex-start;margin-top:6px';
  sub.after(btn);
  offs.push(intercept(btn, () => { void askPregnancyDate(); }));

  const render = () => {
    const st = getState();
    const p = getPregnancy(st);
    const sizeEl = sizeLine?.parentElement as HTMLElement | undefined;
    if (!p) {
      h1.firstChild!.textContent = 'Votre grossesse '; if (sa) setShown(sa, false);
      sub.textContent = 'Indiquez la date pour voir les semaines';
      btn.textContent = 'Indiquer mes dates';
      sp.forEach((c) => { c.textContent = '–'; c.style.cssText = css.off; });
      if (sizeEl) setShown(sizeEl, false);
      return;
    }
    const w = p.weeks, s = semaine(w);
    if (sa) setShown(sa, true);
    h1.firstChild!.textContent = `${w} semaines `;
    sub.textContent = `${TRIM[p.trimester]} trimestre · terme estimé : ${monthYear(p.dueDate)}${p.outOfRange ? ' (à vérifier)' : ''}`;
    btn.textContent = 'Changer mes dates';
    const start = Math.min(36, Math.max(4, w - 3));
    sp.forEach((c, i) => { c.textContent = String(start + i); c.style.cssText = start + i === w ? css.on : css.off; });
    if (sizeEl) setShown(sizeEl, true);
    if (sizeLine) sizeLine.innerHTML = `Environ <b>${s.taille}</b>, comme ${s.comme}<br>Poids : <b>${s.poids}</b>`;
    // carte 1 : prochain rendez-vous noté, sinon suggestion de la semaine (3e trimestre : la valise, avec son vrai compteur)
    const next = st.rdv.filter((r) => !r.fait && r.date >= iso(today())).sort((a, b) => a.date.localeCompare(b.date))[0];
    const [t1, t2] = [...(suiviCard?.querySelectorAll('span span') ?? [])] as HTMLElement[];
    if (t1 && t2) { t1.textContent = next ? next.titre : s.titreCarte; t2.textContent = next ? fmtDate(next.date) : s.sousCarte; }
    const v = valCard ? ([...valCard.querySelectorAll('span span')] as HTMLElement[]) : null;
    if (v?.[1]) v[1].textContent = `${st.valise.length} élément${st.valise.length > 1 ? 's' : ''} sur ${VALISE_N} prêts`;
  };
  // depuis l'accueil, on regarde toujours la semaine en cours
  for (const a of all(root, 'a[href^="/grossesse/"]')) { const h = () => { if (getState().semaineVue !== null) setState({ semaineVue: null }); }; a.addEventListener('click', h, true); offs.push(() => a.removeEventListener('click', h, true)); }
  render();
  offs.push(subscribe(render));
  void router;
  return OFF(offs);
};

export const VALISE_N = 10;

/** « Votre bébé » : taille, poids, semaines restantes de la semaine regardée. */
const BebeContenu: Behavior = (root, { router }) => {
  const render = () => {
    const w = weekShown(), s = semaine(w), p = getPregnancy();
    const h1 = root.querySelector('h1'); if (h1) { h1.textContent = `Votre bébé à ${w} SA`; if (h1.nextElementSibling) h1.nextElementSibling.textContent = s.bebe; }
    const set = (re: RegExp, v: string) => { const e = all(root, 'span').find((x) => re.test(txt(x)) && !x.children.length); if (e) e.textContent = v; };
    set(/^[\d,]+ (cm|mm)$/, s.taille);
    set(/^(\d+|moins de 1) (g|kg)$|^[\d,]+ kg$|^moins de 1 g$/, s.poids);
    const rest = all(root, 'span').find((x) => /^Semaines restantes$/.test(txt(x)))?.previousElementSibling;
    if (rest) rest.textContent = p ? String(Math.max(0, 40 - w)) : '–';
    const img = root.querySelector('img[alt^="Illustration"]'); if (img) img.setAttribute('alt', `Illustration du bébé à ${w} semaines`);
  };
  render();
  // « Son visage » et « Son ouïe » : une courte explication (texte d'exemple, estimations)
  const offs = [subscribe(render)];
  const INFO: [RegExp, string, string][] = [
    [/^Son visage/, 'Son visage', 'Vers le milieu de la grossesse, le visage se précise : les cils et les sourcils se dessinent, les paupières se forment. Ces repères sont des estimations, chaque grossesse avance à son rythme.'],
    [/^Son ouïe/, 'Son ouïe', 'Vers la fin du 2e trimestre, le bébé commence à percevoir les sons : votre voix, les battements de votre cœur, les bruits de la maison. Parlez-lui, chantez : cela vous fait du bien à toutes les deux. Ces repères sont des estimations.'],
  ];
  for (const a of all(root, 'a')) { const m = INFO.find(([re]) => re.test(txt(a))); if (m) offs.push(intercept(a, () => { void askInfo({ title: m[1], text: `${m[2]}\n\nTexte d’exemple, non validé par un professionnel de santé.` }); })); }
  void router;
  return () => offs.forEach((f) => f());
};

/** « Cette semaine » : trois onglets (Mon corps, Conseils, À demander) avec le contenu de la semaine. */
const SemaineContenu: Behavior = (root, { router }) => {
  const tabs = all(root, 'button[aria-pressed]');
  const cards = all(root, 'a').filter((a) => a.querySelectorAll('span span').length >= 2).slice(0, 3);
  let on = 0;
  const p = root.querySelector('h1')?.nextElementSibling;
  const onCss = tabs[0].style.cssText, offCss = tabs[1].style.cssText;
  const show = () => {
    // la page reste en mémoire quand on revient en arrière : la semaine est relue à chaque affichage
    const w = weekShown(), s = semaine(w);
    if (p) p.textContent = `Votre corps à ${w} SA.`;
    const list = [s.corps, s.conseils, s.demander][on];
    tabs.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === on)); b.style.cssText = i === on ? onCss : offCss; });
    cards.forEach((c, i) => { const [a, b] = [...c.querySelectorAll('span span')] as HTMLElement[]; a.textContent = list[i][0]; b.textContent = list[i][1]; });
  };
  show();
  const offs = tabs.map((b, i) => intercept(b, () => { on = i; show(); }));
  offs.push(subscribe(show));
  // toucher une carte : l'article correspondant s'il existe, sinon l'explication complète de la carte
  const ART: Record<string, string> = { 'Jambes lourdes': 'jambes-lourdes', 'Bien manger': 'fer', 'Mieux dormir': 'sommeil', Sommeil: 'sommeil', Boire: 'hydratation', Valise: 'valise', Repos: 'sommeil', 'Premier rendez-vous': 'cpn', Examens: 'cpn',
    'Moustiquaire': 'paludisme-grossesse', 'Prévention du paludisme': 'paludisme-grossesse', 'Fer et acide folique': 'anemie-grossesse', 'Dépistages': 'depistages-grossesse', 'Compter les mouvements': 'mouvements', 'Une alimentation variée': 'manger-enceinte',
    'Cuissons sûres': 'aliments-eviter', 'Boire de l’eau propre': 'eau-propre', 'Signes du travail': 'plan-naissance', 'Préparer le transport': 'plan-naissance', 'Se préparer à allaiter': 'allaitement-exclusif', 'La valise': 'valise', 'Médicaments et plantes': 'plantes-remedes', 'Nausées': 'nausees', 'Un rendez-vous régulier': 'cpn' };
  offs.push(...cards.map((c, i) => intercept(c, () => {
    const [a, b] = [...c.querySelectorAll('span span')].map((x) => txt(x));
    const plus = [semaine(weekShown()).corps, semaine(weekShown()).conseils, semaine(weekShown()).demander][on][i]?.[2];
    if (ART[a]) { voirArticle(router, ART[a]); return; }
    if (plus) { void askInfo({ title: a, text: `${plus}\n\nTexte d’exemple, non validé par un professionnel de santé.` }); return; }
    void askInfo({ title: a, text: `${b}.\n\nSi cela vous inquiète ou si cela dure, parlez-en à votre sage-femme. Texte d’exemple, non validé par un professionnel de santé.` });
  })));
  return OFF(offs);
};

/** « Semaine après semaine » : la semaine en cours est repérée ; toucher une semaine ouvre son contenu. */
const SemainesGrille: Behavior = (root, { router }) => {
  const cells = all(root, 'a').filter((a) => /^\d+$/.test(txt(a)));
  const cur = getPregnancy()?.weeks;
  const on = cells.find((c) => c.style.background !== cells[0].style.background);
  const base = cells.find((c) => c !== on) ?? cells[0];
  cells.forEach((c) => { c.style.cssText = +txt(c) === cur ? (on ?? base).style.cssText : base.style.cssText; });
  const offs = cells.map((c) => intercept(c, () => { setState({ semaineVue: +txt(c) }); router.push('/grossesse/bebe', 'forward'); }));
  return OFF(offs);
};

/** Mon suivi : rendez-vous et questions saisis par vous [NOUVEAU]. */
const Suivi: Behavior = (root) => {
  const ul = root.querySelector('ul')!;
  const tpl = ul.children[0].cloneNode(true) as HTMLElement;
  const done = [...ul.children].find((li) => /^Fait|^Faite/.test(txt(li.querySelectorAll('span span')[1] ?? li))) ?? ul.children[0];
  const todo = ul.children[3] as HTMLElement;
  const doneHtml = (done as HTMLElement).querySelector('span')!.innerHTML, todoHtml = todo.querySelector('span')!.innerHTML;
  const qCard = byText(root, 'a', /^Mes questions à poser/)[0];
  const add = byText(root, 'a', /Ajouter un rendez-vous/)[0];
  const offs: (() => void)[] = [];
  const render = () => {
    const st = getState();
    ul.innerHTML = '';
    const rows = [...st.rdv].sort((a, b) => a.date.localeCompare(b.date));
    if (!rows.length) { const li = document.createElement('li'); li.style.cssText = 'font-size:14px;line-height:1.5;list-style:none'; li.textContent = 'Aucun rendez-vous noté pour l’instant.'; ul.appendChild(li); }
    for (const r of rows) {
      const li = tpl.cloneNode(true) as HTMLElement;
      li.querySelector('span')!.innerHTML = r.fait ? doneHtml : todoHtml;
      const [t, d] = li.querySelectorAll('span span') as unknown as HTMLElement[];
      t.textContent = r.titre; d.textContent = `${r.fait ? 'Fait : ' : ''}${fmtDate(r.date)}`;
      li.style.cursor = 'pointer';
      li.onclick = () => { setState({ rdv: st.rdv.map((x) => (x.id === r.id ? { ...x, fait: !x.fait } : x)) }); };
      li.setAttribute('title', 'Toucher pour marquer fait / à faire');
      const del = document.createElement('button'); del.type = 'button'; del.textContent = 'Supprimer'; del.dataset.nv = '1';
      del.style.cssText = 'border:0;background:#FFFFFF;border-radius:14px;min-height:44px;padding:0 12px;font-weight:800;font-size:13px;color:#121F49;margin-left:auto';
      del.onclick = (e) => { e.stopPropagation(); setState({ rdv: getState().rdv.filter((x) => x.id !== r.id) }); };
      li.style.display = 'flex'; li.style.alignItems = 'center'; li.appendChild(del);
      ul.appendChild(li);
    }
    const sub = qCard?.querySelectorAll('span span')[1];
    if (sub) sub.textContent = st.questions.length ? `${st.questions.length} question${st.questions.length > 1 ? 's' : ''} notée${st.questions.length > 1 ? 's' : ''}` : 'Aucune question notée';
  };
  render(); offs.push(subscribe(render));
  if (add) offs.push(intercept(add, async () => {
    const titre = await askText({ title: 'Rendez-vous ou examen', placeholder: 'Par exemple : échographie, consultation du 6e mois' });
    if (!titre) { if (titre === '') showToast('Écrivez un titre'); return; }
    const d = await askDate({ title: 'Date du rendez-vous', ok: 'Enregistrer' });
    if (d === null || d === 'alt') return;
    const r: Rdv = { id: Date.now(), titre, date: d.value, fait: d.value < iso(today()) };
    setState({ rdv: [...getState().rdv, r] });
  }));
  if (qCard) offs.push(intercept(qCard, async () => {
    const t = await askText({ title: 'Mes questions à poser', placeholder: 'Une question par ligne', initial: getState().questions.join('\n'), ok: 'Enregistrer' });
    if (t === null) return;
    setState({ questions: t.split('\n').map((x) => x.trim()).filter(Boolean) });
  }));
  return OFF(offs);
};

/** Valise : cases gardées, compteur réel. */
const Valise: Behavior = (root, { router }) => {
  const labels = all(root, 'label').filter((l) => l.querySelector('input[type=checkbox]'));
  const p = root.querySelector('h1')?.nextElementSibling;
  const bar = root.querySelector<HTMLElement>('[role=progressbar]');
  const fill = bar?.firstElementChild as HTMLElement | undefined;
  const offs: (() => void)[] = [];
  const paint = () => {
    const n = getState().valise.length;
    if (p) p.textContent = `Ma valise : ${n} sur ${labels.length}.`;
    if (bar) bar.setAttribute('aria-label', `${n} éléments prêts sur ${labels.length}`);
    if (fill) fill.style.width = `${(n / labels.length) * 100}%`;
  };
  for (const l of labels) {
    const input = l.querySelector('input')!, name = txt(l);
    input.checked = getState().valise.includes(name);
    const h = () => { const cur = getState().valise.filter((x) => x !== name); setState({ valise: input.checked ? [...cur, name] : cur }); };
    input.addEventListener('change', h); offs.push(() => input.removeEventListener('change', h));
  }
  const born = byText(root, 'a', /^Mon bébé est né/)[0];
  if (born) offs.push(intercept(born, async () => { if (await babyIsBorn()) router.push('/tabs/accueil', 'root', 'replace'); }));
  paint(); offs.push(subscribe(paint));
  return OFF(offs);
};

export const grossesse: Record<string, Behavior> = { Grossesse8: Grossesse, Grossesse22: Grossesse, Grossesse36: Grossesse, Semaine: SemaineContenu, Semaines: SemainesGrille, Suivi, Naissance: Valise, BebeContenu };
