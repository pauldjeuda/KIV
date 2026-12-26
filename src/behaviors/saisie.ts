import { addEntries, getState, reglesRevenues, undoLast } from '../data/store';
import { addDays, iso, mondayOf, MOIS, today, cap, parse, diffDays } from '../data/dates';
import { showToast } from '../components/toast';
import { askChoice, askText } from '../components/prompt';
import { detailRegles } from '../domain/regles';
import { enceinte, typeSaignement } from '../domain/situation';
import { alerterSymptomes, proposerAide, suivie } from './alertes';
import { SIGNES_ENCEINTE, SIGNES_SUITES } from '../domain/alertes';
import { lectures } from './lectures';
import { voirArticle } from './explorer';
import { enregistrerRegles, noterGlaire, noterTemperature, noterTestOvulation, rapportNonProtege } from './situations';
import { all, byText, intercept, setShown, type Behavior, type Router, txt } from './dom';

let dirty = false;
let chosenDate = iso(today());
/** Remet « aujourd'hui » comme date de saisie (à appeler avant d'ouvrir un écran de saisie hors du menu Saisie). */
export const resetChosenDate = () => { chosenDate = iso(today()); };
/** « Enregistrer » ne compte qu'une fois : un double appui ne crée pas deux saisies. */
export function uneFois() { let pris = false; return { libre: () => { if (pris) return false; pris = true; window.setTimeout(() => { pris = false; }, 1200); return true; } }; }
const OFF = (offs: (() => void)[]) => () => offs.forEach((f) => f());

/** Retour / Fermer : si des changements sont en cours, l'alerte « Quitter sans enregistrer ? » s'ouvre. */
function closers(root: HTMLElement, router: Router, offs: (() => void)[]) {
  const close = () => { if (dirty) router.push('/saisie/quitter', 'forward'); else router.goBack(); };
  for (const a of all(root, 'a[aria-label=Fermer],a[aria-label=Retour]')) offs.push(intercept(a, close));
  const h = (e: Event) => { if (dirty) { e.preventDefault(); router.push('/saisie/quitter', 'forward'); } };
  window.addEventListener('kiva:back', h);
  offs.push(() => window.removeEventListener('kiva:back', h));
}

/** Choix facultatif : rien au départ ; toucher de nouveau le choix fait l'annule. */
function facultatif(buttons: HTMLElement[], paint: (i: number) => void, onChange: (i: number) => void) {
  let s = -1; paint(-1);
  return buttons.map((b, i) => intercept(b, () => { s = s === i ? -1 : i; dirty = true; paint(s); onChange(s); }));
}

/** Puces à choix unique avec coche (comme « Aujourd'hui » dans la maquette). */
function chipPainter(buttons: HTMLElement[]) {
  const on = buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? buttons[0];
  const check = (buttons.find((b) => b.querySelector('svg')) ?? on).querySelector('svg')?.outerHTML ?? '';
  const onBorder = on.style.borderColor;
  const paint = (sel: number) => buttons.forEach((b, i) => {
    b.setAttribute('aria-pressed', String(i === sel));
    b.style.borderColor = i === sel ? onBorder : 'transparent';
    b.querySelector('svg')?.remove();
    if (i === sel) b.insertAdjacentHTML('afterbegin', check);
  });
  return paint;
}
function checkChips(buttons: HTMLElement[], onPick: (i: number) => boolean | void, expose?: { paint?: (i: number) => void }) {
  const paint = chipPainter(buttons);
  if (expose) expose.paint = paint;
  return buttons.map((b, i) => intercept(b, () => { if (onPick(i) !== false) paint(i); }));
}

/** Tuiles à choix multiple : bord foncé + fond teinté quand choisies. */
function multiTiles(buttons: HTMLElement[], onChange: () => void) {
  const was = buttons.map((b) => b.getAttribute('aria-pressed') === 'true');
  const tint = buttons.map((b, i) => {
    const circle = b.firstElementChild as HTMLElement | null;
    return was[i] ? b.style.background : (circle?.tagName === 'SPAN' ? circle.style.background : b.style.background);
  });
  const selBorder = buttons.find((b, i) => was[i])?.style.borderColor ?? '#121F49';
  const state = buttons.map(() => false); // rien n'est choisi au départ
  buttons.forEach((_, i) => queueMicrotask(() => paint(i)));
  const paint = (i: number) => { buttons[i].setAttribute('aria-pressed', String(state[i])); buttons[i].style.borderColor = state[i] ? selBorder : 'transparent'; buttons[i].style.background = state[i] ? tint[i] : '#FFFFFF'; };
  return buttons.map((b, i) => intercept(b, () => { state[i] = !state[i]; paint(i); dirty = true; onChange(); }));
}

const Saisie: Behavior = (root, { router }) => {
  dirty = false; chosenDate = iso(today());
  let jour = chosenDate; // le jour coché sur CET écran : un enregistrement remet la date à aujourd'hui, pas la case cochée
  const offs: (() => void)[] = [resetChosenDate];
  const reprendre = () => { chosenDate = jour; };
  root.addEventListener('click', reprendre, true); offs.push(() => root.removeEventListener('click', reprendre, true));
  for (const a of all(root, 'a[aria-label=Fermer]')) offs.push(intercept(a, () => router.goBack()));
  const chips = all(root, 'button[aria-pressed]');
  const chipApi: { paint?: (i: number) => void } = {};
  const labelOf = chips[2].lastChild;
  offs.push(...checkChips(chips, (i) => {
    if (i === 2) { pickDate(); return false; }
    jour = chosenDate = iso(addDays(today(), i === 1 ? -1 : 0));
    if (labelOf) labelOf.textContent = 'Autre date';
  }, chipApi));
  // « Autre date » : sélecteur de date du téléphone, jours à venir exclus
  const other = chips[2];
  const input = document.createElement('input');
  input.type = 'date'; input.max = iso(today()); input.setAttribute('aria-label', 'Choisir une date');
  input.style.cssText = 'position:absolute;opacity:0;pointer-events:none;width:1px;height:1px';
  other.after(input); // à côté du bouton : un champ dans un bouton n'est pas lisible par un lecteur d'écran
  const pickDate = () => { try { input.showPicker(); } catch { input.focus(); input.click(); } };
  const onPick = () => {
    if (!input.value) return;
    if (input.value > iso(today())) { showToast('Vous ne pouvez pas choisir un jour à venir'); return; }
    jour = chosenDate = input.value;
    chipApi.paint?.(2);
    if (labelOf) labelOf.textContent = `${parse(input.value).getDate()} ${MOIS[parse(input.value).getMonth()]}`;
  };
  input.addEventListener('change', onPick);
  offs.push(() => { input.removeEventListener('change', onPick); input.remove(); });
  // [NOUVEAU] Rappel et Note : on écrit le texte avant d'enregistrer
  const quick = (label: RegExp, kind: 'note', title: string, ask: string) => {
    for (const a of byText(root, 'a', label)) offs.push(intercept(a, async () => {
      const t = await askText({ title: ask, placeholder: title === 'Note' ? 'Ce que vous voulez garder en tête…' : 'Par exemple : prendre rendez-vous, acheter…' });
      if (t === null) return;
      if (!t) { showToast('Écrivez un texte pour enregistrer'); return; }
      addEntries([{ date: chosenDate, kind, label: title, detail: t }]); router.push('/saisie/enregistre', 'forward');
    }));
  };
  quick(/^Rappel$/, 'note', 'Rappel', 'Votre rappel');
  quick(/^Note$/, 'note', 'Note', 'Votre note');
  // [NOUVEAU] Intimité : seulement si le suivi est activé dans Confidentialité (désactivé par défaut)
  if (getState().intimite) {
    const note = byText(root, 'a', /^Note$/)[0];
    if (note) {
      const t = note.cloneNode(true) as HTMLElement;
      t.dataset.nv = '1'; t.removeAttribute('href'); t.style.background = '#D6EBFC'; t.style.cursor = 'pointer';
      const svg = t.querySelector('svg');
      if (svg) svg.innerHTML = '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill="none" stroke="#121F49" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>';
      const lab = [...t.childNodes].find((c) => c.nodeType === 3); if (lab) lab.textContent = 'Intimité';
      note.after(t);
      offs.push(intercept(t, async () => {
        const c = await askChoice({ title: 'Intimité', text: 'Cette saisie reste discrète : elle n’apparaît ni sur l’accueil, ni dans le rapport pour le médecin.', choices: ['Protégé', 'Non protégé', 'Je préfère ne pas préciser'] });
        if (c === null) return;
        addEntries([{ date: chosenDate, kind: 'intimite', label: 'Intimité', detail: c }]);
        const d = chosenDate;
        router.push('/saisie/enregistre', 'forward');
        if (c === 'Non protégé') await rapportNonProtege(d);
      }));
    }
  }
  // [NOUVEAU] projet bébé : test d'ovulation et température ; enceinte ou après une naissance : température (fièvre)
  const mode = getState().mode, projet = mode === 'conception';
  if (projet || mode === 'grossesse' || mode === 'naissance' || suivie()) {
    const note = byText(root, 'a', /^Note$/)[0];
    const tuile = (nom: string, fn: () => Promise<boolean>) => {
      const t = note.cloneNode(true) as HTMLElement;
      t.dataset.nv = '1'; t.removeAttribute('href'); t.style.background = '#CDD9CE'; t.style.cursor = 'pointer';
      const svg = t.querySelector('svg');
      if (svg) svg.innerHTML = '<path d="M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0z" fill="none" stroke="#121F49" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>';
      const lab = [...t.childNodes].find((c) => c.nodeType === 3); if (lab) lab.textContent = nom;
      note.parentElement!.appendChild(t); offs.push(() => t.remove());
      offs.push(intercept(t, async () => { if (await fn()) router.push('/saisie/enregistre', 'forward'); }));
    };
    if (note) { if (projet) { tuile('Test d’ovulation', () => noterTestOvulation(chosenDate)); tuile('Glaire', () => noterGlaire(chosenDate)); } tuile('Température', () => noterTemperature(chosenDate, router)); }
  }
  const go = byText(root, 'a', /^Mes règles ont commencé/)[0];
  if (go) offs.push(intercept(go, () => {
    if (getState().entries.some((e) => e.kind === 'regles' && e.date === chosenDate)) { showToast('Vos règles sont déjà notées ce jour-là'); return; }
    // le flux n'a pas été demandé : on ne l'invente pas
    void enregistrerRegles([{ date: chosenDate, kind: 'regles', label: 'Règles', detail: '' }], router).then((r) => { if (r === 'note') router.push('/saisie/enregistre', 'forward'); });
  }));
  // enceinte, après un accouchement ou une perte : on ne parle pas de règles
  const libelle = go && [...go.childNodes].find((n) => n.nodeType === 3);
  if (libelle && typeSaignement(getState(), iso(today()), reglesRevenues()) !== 'regles') libelle.textContent = 'Noter un saignement';
  return OFF(offs);
};

const Regles: Behavior = (root, { router }) => {
  dirty = false;
  const offs: (() => void)[] = [];
  closers(root, router, offs);
  const btns = all(root, 'button:not([data-nv])');
  const days = btns.slice(0, 7), flux = btns.slice(7, 11), coul = btns.slice(11, 15), caill = btns.slice(15, 18);
  const picked = parse(chosenDate);
  let weekStart = mondayOf(picked);
  const sel = new Set<string>([chosenDate]);
  const mois = byText(root, 'h2,h3,div,span', /^(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) \d{4}$/i)[0];
  days.forEach((b) => { const n = b.querySelectorAll('span')[1]; if (n) n.style.fontSize = '19px'; }); // blanc sur orange : lisible à partir de 19 px
  const onSt = days.find((b) => b.getAttribute('aria-pressed') === 'true')!;
  const offSt = days.find((b) => b !== onSt)!;
  const dayCss = { on: [onSt.style.background, onSt.style.color], off: [offSt.style.background, offSt.style.color] };
  const isFuture = (d: Date) => diffDays(d, today()) > 0;
  const paint2 = () => {
    days.forEach((b, i) => {
      const d = addDays(weekStart, i), key = iso(d), s2 = sel.has(key);
      b.querySelectorAll('span')[1].textContent = String(d.getDate());
      b.setAttribute('aria-pressed', String(s2)); b.style.background = dayCss[s2 ? 'on' : 'off'][0]; b.style.color = dayCss[s2 ? 'on' : 'off'][1];
      b.style.opacity = isFuture(d) ? '0.4' : '1'; b.setAttribute('aria-disabled', String(isFuture(d)));
    });
    const mid = addDays(weekStart, 3);
    if (mois) mois.textContent = `${cap(MOIS[mid.getMonth()])} ${mid.getFullYear()}`;
    if (nextB) nextB.style.opacity = isFuture(addDays(weekStart, 7)) ? '0.3' : '1';
  };
  // [NOUVEAU] flèches pour changer de semaine (jours passés)
  const arrow = (label: string, ch: string) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.nv = '1'; b.setAttribute('aria-label', label); b.textContent = ch; b.style.cssText = 'border:0;background:transparent;font-size:22px;font-weight:800;min-width:44px;min-height:44px;color:inherit;cursor:pointer'; return b; };
  const prevB = arrow('Semaine précédente', '‹'), nextB = arrow('Semaine suivante', '›');
  if (mois?.parentElement) {
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;justify-content:space-between';
    const parent = mois.parentElement;
    parent.insertBefore(row, mois); row.append(prevB, mois, nextB);
    offs.push(() => { row.replaceWith(mois); });
  }
  offs.push(intercept(prevB, () => { weekStart = addDays(weekStart, -7); paint2(); }));
  offs.push(intercept(nextB, () => { const n = addDays(weekStart, 7); if (isFuture(n)) { showToast('Vous ne pouvez pas noter un jour à venir'); return; } weekStart = n; paint2(); }));
  paint2();
  days.forEach((b, i) => offs.push(intercept(b, () => {
    const d = addDays(weekStart, i), key = iso(d);
    if (isFuture(d)) { showToast('Vous ne pouvez pas noter un jour à venir'); return; }
    sel.has(key) ? sel.delete(key) : sel.add(key); dirty = true; paint2();
  })));
  // flux, couleur, caillots : facultatifs, rien de précoché
  let f = -1, c = -1, k = -1;
  const fOn = flux.find((b) => b.getAttribute('aria-pressed') === 'true') ?? flux[0], fOff = flux.find((b) => b !== fOn)!;
  const fx = { on: [fOn.style.background, fOn.style.borderColor], off: [fOff.style.background, fOff.style.borderColor] };
  offs.push(...facultatif(flux, (s) => flux.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === s)); [b.style.background, b.style.borderColor] = fx[i === s ? 'on' : 'off']; }), (i) => { f = i; }));
  // couleurs : anneau autour de la pastille choisie
  const cOn = coul.find((b) => b.getAttribute('aria-pressed') === 'true') ?? coul[0], cOff = coul.find((b) => b !== cOn)!;
  const ring = cOn.querySelector('span')!.style.boxShadow, noRing = cOff.querySelector('span')!.style.boxShadow;
  const onW = cOn.style.fontWeight, offW = cOff.style.fontWeight;
  offs.push(...facultatif(coul, (s) => coul.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === s)); b.style.fontWeight = i === s ? onW : offW; (b.querySelector('span') as HTMLElement).style.boxShadow = i === s ? ring : noRing; }), (i) => { c = i; }));
  offs.push(...facultatif(caill, chipPainter(caill), (i) => { k = i; }));
  const save = byText(root, 'a', /^Enregistrer/)[0];
  if (save) offs.push(intercept(save, () => {
    if (!sel.size) { showToast('Touchez au moins un jour'); return; }
    const lu = (l: HTMLElement[], i: number) => (i < 0 ? undefined : txt(l[i]));
    const detail = detailRegles({ fluxTexte: lu(flux, f), couleur: lu(coul, c), caillots: lu(caill, k) });
    const fl = f < 0 ? undefined : (['traces', 'leger', 'moyen', 'abondant'] as const)[f];
    const dates = [...sel].sort();
    void enregistrerRegles(dates.map((date) => ({ date, kind: 'regles' as const, label: 'Règles', detail, ...(fl ? { flux: fl } : {}) })), router).then((r) => {
      if (!r) return;
      dirty = false; resetChosenDate();
      if (r === 'note') router.push('/saisie/enregistre', 'forward');
    });
  }));
  return OFF(offs);
};

const Symptomes: Behavior = (root, { router }) => {
  const verrou = uneFois();
  dirty = false;
  const date = chosenDate;
  const offs: (() => void)[] = [];
  closers(root, router, offs);
  const tiles = all(root, 'button');
  // [NOUVEAU] signes propres à la grossesse, à ses suites, ou aux cycles qui changent avec l'âge ; sans dessin (aucune illustration n'existe pour eux)
  const plus = [...(enceinte(getState()) ? SIGNES_ENCEINTE : suivie() ? SIGNES_SUITES : []), ...(getState().etape === 'transition' ? ['Bouffées de chaleur', 'Sueurs la nuit'] : [])];
  if (tiles.length) for (const nom of plus) {
    const t = tiles[tiles.length - 1].cloneNode(true) as HTMLElement;
    t.dataset.nv = '1'; t.setAttribute('aria-pressed', 'false'); t.replaceChildren(nom);
    tiles[0].parentElement!.appendChild(t); tiles.push(t); offs.push(() => t.remove());
  }
  offs.push(...multiTiles(tiles, () => {}));
  const range = root.querySelector<HTMLInputElement>('input[type=range]');
  const out = byText(root, 'span', /^\d+ sur \d+$/)[0];
  // la douleur n'est notée que si le curseur a été touché
  let douleur = false;
  if (range && out) {
    range.value = '0'; range.style.opacity = '.45'; out.textContent = 'Non notée';
    const h = () => { douleur = true; range.style.opacity = ''; out.textContent = `${range.value} sur ${range.max || 10}`; dirty = true; };
    range.addEventListener('input', h); range.addEventListener('click', h);
    offs.push(() => { range.removeEventListener('input', h); range.removeEventListener('click', h); });
  }
  const save = byText(root, 'a', /^Enregistrer/)[0];
  if (save) offs.push(intercept(save, () => {
    const names = tiles.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => txt(b));
    if (!names.length) { showToast('Choisissez au moins un symptôme'); return; }
    if (!verrou.libre()) return;
    addEntries([{ date, kind: 'symptomes', label: 'Symptômes', detail: `${names.join(', ')}${douleur && range ? ` · douleur ${range.value}/10` : ''}` }]);
    dirty = false; resetChosenDate();
    void alerterSymptomes(date, names, douleur && range ? Number(range.value) : null, router).then((ailleurs) => { if (!ailleurs) router.push('/saisie/enregistre', 'forward'); });
  }));
  return OFF(offs);
};

const Humeur: Behavior = (root, { router }) => {
  const verrou = uneFois();
  dirty = false;
  const date = chosenDate;
  const offs: (() => void)[] = [];
  closers(root, router, offs);
  const btns = all(root, 'button');
  const moods = btns.slice(0, 6), energy = btns.slice(6, 11), minus = btns[11], plus = btns[12];
  let m = -1; // rien n'est choisi au départ
  offs.push(choice2(moods, Math.max(0, moods.findIndex((b) => b.getAttribute('aria-pressed') === 'true')), (i) => { m = i; dirty = true; }, true));
  const onBg = energy[0].style.background, offBg = energy[energy.length - 1].style.background;
  let e = 0, touched = false, slept = false;
  const paintE = () => energy.forEach((b, i) => { b.style.background = i < e ? onBg : offBg; b.setAttribute('aria-pressed', String(i === e - 1)); });
  paintE();
  energy.forEach((b, i) => offs.push(intercept(b, () => { e = i + 1; touched = true; dirty = true; paintE(); })));
  const out = byText(root, 'span', /^\d+ h( \d+)?$/)[0];
  let min = 450;
  const fmt = () => { const h = Math.floor(min / 60), r = min % 60; return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`; };
  if (out) out.textContent = fmt();
  offs.push(intercept(minus, () => { min = Math.max(0, min - 30); slept = true; dirty = true; if (out) out.textContent = fmt(); }));
  offs.push(intercept(plus, () => { min = Math.min(16 * 60, min + 30); slept = true; dirty = true; if (out) out.textContent = fmt(); }));
  const save = byText(root, 'a', /^Enregistrer/)[0];
  if (save) offs.push(intercept(save, () => {
    if (m < 0) { showToast('Choisissez votre humeur'); return; }
    if (!verrou.libre()) return;
    addEntries([{ date, kind: 'humeur', label: 'Humeur', detail: `${txt(moods[m])}${touched ? ` · énergie ${e}/5` : ''}${slept ? ` · sommeil ${fmt()}` : ''}` }]);
    dirty = false; resetChosenDate();
    void proposerAide(router).then((ailleurs) => { if (!ailleurs) router.push('/saisie/enregistre', 'forward'); });
  }));
  return OFF(offs);
};

/** Choix unique de tuiles d'humeur (bord + fond teinté). */
function choice2(buttons: HTMLElement[], initial: number, onChange: (i: number) => void, startEmpty = false) {
  const on = buttons[initial];
  const onBg = on.style.background, onBorder = on.style.borderColor;
  const offBg = buttons.find((_, i) => i !== initial)!.style.background;
  const paint = (s: number) => buttons.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === s)); b.style.background = i === s ? onBg : offBg; b.style.borderColor = i === s ? onBorder : 'transparent'; });
  paint(startEmpty ? -1 : initial);
  const offs = buttons.map((b, i) => intercept(b, () => { paint(i); onChange(i); }));
  return () => offs.forEach((f) => f());
}

const Enregistre: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const home = byText(root, 'a', /^Retour à l.accueil/)[0];
  if (home) offs.push(intercept(home, () => {
    router.push('/tabs/accueil', 'root', 'replace');
    window.setTimeout(() => showToast('Saisie enregistrée', { label: 'Annuler', run: () => undoLast() }), 350);
  }));
  const undo = byText(root, 'a', /^Annuler la saisie/)[0];
  if (undo) offs.push(intercept(undo, () => { undoLast(); showToast('Saisie annulée'); router.goBack(); }));
  // « À lire pour vous » : la première lecture proposée d'après ce qui vient d'être noté
  const lire = byText(root, 'span', /^À lire pour vous$/)[0]?.closest('div') as HTMLElement | null | undefined;
  const l = lectures(1)[0];
  if (lire) {
    setShown(lire, !!l);
    if (l) {
      const [sur, sous] = lire.querySelectorAll<HTMLElement>('span span');
      sur.textContent = l.article.titre; sous.textContent = l.raison;
      lire.setAttribute('role', 'button'); lire.tabIndex = 0; lire.style.cursor = 'pointer';
      const ouvrir = () => voirArticle(router, l.id);
      offs.push(intercept(lire, ouvrir));
      lire.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(); } };
    }
  }
  return OFF(offs);
};

const Quitter: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const keep = byText(root, 'a', /^Continuer la saisie/)[0];
  if (keep) offs.push(intercept(keep, () => router.goBack()));
  const quit = byText(root, 'a', /^Quitter$/)[0];
  if (quit) offs.push(intercept(quit, () => { dirty = false; router.push('/tabs/accueil', 'root', 'replace'); }));
  return OFF(offs);
};

export const saisie: Record<string, Behavior> = { Saisie, Regles, Symptomes, Humeur, Enregistre, Quitter };
