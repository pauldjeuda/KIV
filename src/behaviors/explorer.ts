import { getContexte, getState, subscribe } from '../data/store';
import { recommander } from '../domain/recos';
import { arreterVoix, lireAVoixHaute, voixPossible } from '../data/voix';
import { showToast } from '../components/toast';
import { tr } from '../i18n/tr';
import { conseilRepas } from '../content/repas';
import { ARTICLES, CATEGORIES, NUTRITION, chercher, type Article, type Categorie } from '../content/articles';
import { all, byText, carte, intercept, setShown, txt, type Behavior } from './dom';

let vu = 'cycle';
const listeners = new Set<() => void>();
const choisir = (id: string) => { vu = id; listeners.forEach((f) => f()); };
/** Ouvre un article embarqué (depuis l'accueil, « Cette semaine »…). */
export function voirArticle(router: { push: (p: string, d?: any) => void }, id: string) { choisir(id); router.push('/tabs/explorer/article', 'forward'); }
export const articleVu = () => ARTICLES.find((a) => a.id === vu) ?? ARTICLES[0];

/** Explorer : recherche et filtres sur les articles embarqués. */
const Explorer: Behavior = (root, { router }) => {
  const input = root.querySelector<HTMLInputElement>('input[type=search], input')!;
  const feature = all(root, 'a').find((a) => a.querySelector('img') && a.querySelectorAll(':scope > span').length >= 2)!;
  const [titleEl, subEl] = [...feature.querySelectorAll(':scope > span')] as HTMLElement[];
  const chips = all(root, 'a').filter((a) => CATEGORIES.some((c) => txt(a) === c));
  const chipOff = chips[0].style.cssText;
  const list = document.createElement('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:10px';
  feature.after(list);
  const empty = document.createElement('p'); empty.style.cssText = 'margin:0;font-size:14px;line-height:1.5'; empty.textContent = 'Aucun article ne correspond à votre recherche.';
  list.after(empty);
  let cat: Categorie | null = null;
  const offs: (() => void)[] = [];
  // les lectures qui conviennent à la situation passent en premier ; une recherche garde aussi cet ordre
  const parInteret = (l: Article[]) => { const rang = new Map(recommander(getContexte(), 99).map((r, i) => [r.id, i])); return [...l].sort((a, b) => (rang.get(a.id) ?? 999) - (rang.get(b.id) ?? 999)); };
  const open = (a: Article) => { choisir(a.id); router.push('/tabs/explorer/article', 'forward'); };
  const paint = () => {
    const res = parInteret(chercher(input.value, cat, getState().masquerBebe));
    chips.forEach((c) => { const on = txt(c) === cat; c.style.cssText = chipOff; if (on) { c.style.background = '#121F49'; c.style.color = '#FFFFFF'; } if (txt(c) !== 'Nutrition') c.setAttribute('aria-pressed', String(on)); });
    empty.style.display = res.length ? 'none' : 'block';
    setShown(feature, res.length > 0);
    list.innerHTML = '';
    if (res[0]) { titleEl.textContent = res[0].titre; subEl.textContent = `${res[0].minutes} minutes de lecture`; feature.onclick = (e) => { e.preventDefault(); e.stopPropagation(); open(res[0]); }; }
    for (const a of res.slice(1)) {
      const row = document.createElement('button'); row.type = 'button';
      row.style.cssText = 'text-align:left;border:0;border-radius:20px;background:#FFFFFF;padding:12px 16px;display:flex;flex-direction:column;gap:2px;min-height:56px;font-family:inherit;color:#121F49';
      row.innerHTML = '<span style="font-weight:800;font-size:15px"></span><span style="font-size:13px;color:#365766"></span>';
      (row.children[0] as HTMLElement).textContent = a.titre; (row.children[1] as HTMLElement).textContent = `${a.cat} · ${a.minutes} min`;
      row.onclick = () => open(a);
      list.appendChild(row);
    }
  };
  input.addEventListener('input', paint); offs.push(() => input.removeEventListener('input', paint));
  chips.forEach((c) => { c.setAttribute('role', txt(c) === 'Nutrition' ? 'link' : 'button'); if (txt(c) === 'Nutrition') c.removeAttribute('aria-pressed'); });
  chips.forEach((c) => { if (txt(c) === 'Nutrition') return; offs.push(intercept(c, () => { cat = cat === txt(c) ? null : (txt(c) as Categorie); paint(); })); });
  paint(); offs.push(subscribe(paint));
  return () => { offs.forEach((f) => f()); list.remove(); empty.remove(); feature.onclick = null; };
};

/** Article : le texte de l'article choisi. La page reste en mémoire quand on revient en arrière : elle se met à jour à chaque nouveau choix. */
const Article: Behavior = (root) => {
  const h1 = root.querySelector('h1');
  const intro = h1?.nextElementSibling?.nextElementSibling as HTMLElement | null | undefined; // <p> d'introduction (après la mention « Exemple »)
  const h2 = root.querySelector('h2');
  const p2 = h2?.nextElementSibling as HTMLElement | null | undefined;
  if (!h1 || !intro || !h2 || !p2) return;
  // carte « Quand consulter ? » et bouton « Noter mes règles » : adaptés au sujet de l'article
  const quand = byText(root, 'a', /^Quand consulter/)[0];
  const sous = quand?.querySelectorAll('span span')[1] as HTMLElement | undefined;
  const noter = byText(root, 'a', /^Noter mes règles/)[0];
  const QUAND: Record<string, string> = { Cycle: 'Règles très douloureuses ou absentes', Grossesse: 'Saignement, convulsions, bébé qui bouge moins', Nutrition: 'Grande fatigue, vertiges, vomissements', 'Bien-être': 'Si cela dure ou vous pèse', Bébé: 'Bébé qui ne tète plus, fièvre, mère qui saigne', 'Santé intime': 'Pertes, douleurs, brûlures' };
  // [NOUVEAU] écouter l'article, avec la voix du téléphone
  const ecouter = document.createElement('button'); ecouter.type = 'button'; ecouter.dataset.nv = '1'; ecouter.dataset.h = '1';
  ecouter.style.cssText = 'border:0;background:#D6EBFC;border-radius:24px;min-height:48px;padding:0 18px;font-family:inherit;font-weight:800;font-size:15px;color:#121F49;align-self:flex-start;flex-shrink:0';
  let lit = false; const etiquette = () => { ecouter.textContent = lit ? 'Arrêter la lecture' : 'Écouter'; }; etiquette();
  if (voixPossible()) intro.before(ecouter);
  ecouter.onclick = async () => {
    if (lit) { lit = false; etiquette(); await arreterVoix(); return; }
    const a = articleVu(); lit = true; etiquette();
    const ok = await lireAVoixHaute([a.titre, a.intro, ...a.sections.flatMap((x) => [x.h, x.p])].map((x) => tr(x)));
    if (!ok) showToast('Aucune voix française n’est installée sur ce téléphone');
    if (articleVu() === a) { lit = false; etiquette(); }
  };
  const render = () => {
    const a = articleVu();
    if (lit) { lit = false; void arreterVoix(); } etiquette();
    if (sous) sous.textContent = QUAND[a.cat] ?? QUAND.Cycle;
    if (noter) setShown(noter, a.cat === 'Cycle');
    root.querySelectorAll('[data-gen]').forEach((e) => e.remove());
    h1.textContent = a.titre; intro.textContent = a.intro;
    let anchor: HTMLElement = p2;
    a.sections.forEach((sec, i) => {
      if (i === 0) { h2.textContent = sec.h; p2.textContent = sec.p; return; }
      const hh = h2.cloneNode(false) as HTMLElement, pp = p2.cloneNode(false) as HTMLElement;
      hh.textContent = sec.h; pp.textContent = sec.p; hh.dataset.gen = '1'; pp.dataset.gen = '1';
      anchor.after(hh); hh.after(pp); anchor = pp;
    });
    root.closest('.ion-page')?.querySelector('.kiva-body')?.scrollTo?.(0, 0);
  };
  render();
  listeners.add(render);
  return () => { void arreterVoix(); ecouter.remove(); listeners.delete(render); root.querySelectorAll('[data-gen]').forEach((e) => e.remove()); };
};

/** Nutrition : les trois onglets (Fer, Calcium, Hydratation) changent les listes. */
const Nutrition: Behavior = (root, { router }) => {
  const tabs = all(root, 'button[aria-pressed]');
  const cards = all(root, 'a').filter((a) => a.querySelectorAll('span span').length >= 2);
  const onCss = tabs[0].style.cssText, offCss = tabs[1].style.cssText;
  const keys = ['Fer', 'Calcium', 'Hydratation'] as const;
  const show = (i: number) => {
    tabs.forEach((b, j) => { b.setAttribute('aria-pressed', String(j === i)); b.style.cssText = j === i ? onCss : offCss; });
    NUTRITION[keys[i]].forEach((it, j) => { const [t, s] = cards[j].querySelectorAll('span span') as unknown as HTMLElement[]; t.textContent = it.t; s.textContent = it.s; });
  };
  show(0);
  // [NOUVEAU] un conseil qui dépend du moment de vie, au-dessus de la liste
  const avis = () => { const c = getContexte(), r = conseilRepas(c); return carte({ bg: '#CDD9CE', sur: r.sur, titre: r.titre, texte: r.texte, boutons: r.article ? [['En savoir plus', () => { choisir(r.article!); router.push('/tabs/explorer/article', 'forward'); }]] : undefined }); };
  let bloc = avis(); cards[0].before(bloc);
  const un = subscribe(() => { const n = avis(); bloc.replaceWith(n); bloc = n; });
  const offs = tabs.map((b, i) => intercept(b, () => show(i)));
  const id = () => (tabs.findIndex((b) => b.getAttribute('aria-pressed') === 'true') === 1 ? null : tabs.findIndex((b) => b.getAttribute('aria-pressed') === 'true') === 0 ? 'fer' : 'hydratation');
  offs.push(...cards.map((c) => intercept(c, () => { const t = id(); if (t) { choisir(t); router.push('/tabs/explorer/article', 'forward'); } })));
  offs.push(un, () => bloc.remove());
  return () => offs.forEach((f) => f());
};

export const explorer: Record<string, Behavior> = { Explorer, Article, Nutrition };
