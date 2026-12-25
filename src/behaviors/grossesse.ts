import { getAnalysis, getPregnancy, getState, lastPeriodStart, setState, startPregnancy, subscribe, weekShown, type Rdv } from '../data/store';
import { reperesBebe, semaine } from '../content/semaines';
import mere22 from '../assets/Grossesse22-1.svg?raw';
import mere36 from '../assets/Grossesse36-1.svg?raw';
import { avecVentre, dessinBebe, enUrl } from '../illustrations/bebe';
import { blocLectures } from './lectures';
import { alerterTension } from './alertes';
import { lireTension } from '../domain/alertes';
import { fmtKg, lireNombre } from '../domain/carnet';
import { MOUVEMENTS_DES } from '../domain/seuils';
import { KEYS } from '../domain/reminders';
import { askNotificationPermission, syncNotifications } from '../data/notifs';
import { decalageCycle, lireSemaines, lmpFromDue, lmpFromEcho, monthYear, validDue, validLmp, type SourceTerme } from '../domain/pregnancy';
import { plus } from '../domain/periods';
import { nJours } from '../domain/resume';
import { askChoice, askConfirm, askDate, askInfo, askText } from '../components/prompt';
import { voirArticle } from './explorer';
import { babyIsBorn } from './naissance';
import { showToast } from '../components/toast';
import { addDays, iso, today, MOIS, parse } from '../data/dates';
import { fermerGrossesse } from './situations';
import { all, byText, carte, intercept, setShown, txt, type Behavior, type Router } from './dom';

const OFF = (offs: (() => void)[]) => () => offs.forEach((f) => f());
const TRIM = ['', '1er', '2e', '3e'];

const PAR_REGLES = 'Mes dernières règles', PAR_TERME = 'Le terme donné par un soignant', PAR_ECHO = 'Une échographie';
/** [NOUVEAU] Dates de la grossesse : dernières règles, terme donné par un soignant, ou échographie. Les dates sont des estimations. */
export async function askPregnancyDate(): Promise<boolean> {
  const t = iso(today()), st = getState();
  const src = await askChoice({ title: 'Que connaissez-vous ?', text: 'L’échographie et le terme donné par un soignant sont plus sûrs que le calcul depuis les règles.', choices: [PAR_REGLES, PAR_TERME, PAR_ECHO] });
  if (src === null) return false;
  let lmp: string, source: SourceTerme, decalage = 0;
  if (src === PAR_TERME) {
    const b = await askDate({ title: 'Date du terme prévue', min: iso(addDays(today(), -14)) });
    if (b === null || b === 'alt') return false;
    if (!validDue(b.value, t)) { showToast('Cette date n’est pas possible pour un terme'); return false; }
    lmp = lmpFromDue(b.value); source = 'soignant';
  } else if (src === PAR_ECHO) {
    const e = await askDate({ title: 'Date de l’échographie', max: t });
    if (e === null || e === 'alt') return false;
    const v = await askText({ title: 'Âge de la grossesse ce jour-là', text: 'Il est écrit sur le compte rendu, en semaines et jours.', placeholder: 'Par exemple : 12 semaines + 3 jours', ok: 'Enregistrer' });
    if (v === null) return false;
    const age = lireSemaines(v);
    if (age === null) { showToast('Écrivez les semaines puis les jours, par exemple 12 + 3'); return false; }
    lmp = lmpFromEcho(e.value, age); source = 'echographie';
    if (!validLmp(lmp, t)) { showToast('Ces dates ne vont pas ensemble : vérifiez la date et les semaines'); return false; }
  } else {
    const derniere = st.lmp ? null : lastPeriodStart(st);
    const a = await askDate({ title: 'Premier jour de vos dernières règles', text: derniere ? 'Kiva propose les dernières règles que vous avez notées.' : undefined, max: t, initial: derniere ?? undefined });
    if (a === null || a === 'alt') return false;
    if (!validLmp(a.value, t)) { showToast('Cette date n’est pas possible : choisissez une date passée, de moins de 10 mois'); return false; }
    if (st.lmp && (st.termeSource === 'echographie' || st.termeSource === 'soignant') && !(await askConfirm({ title: 'Remplacer le terme ?', text: 'Le terme actuel vient d’un soignant ou d’une échographie. Il est plus sûr que ce calcul.', ok: 'Remplacer' }))) return false;
    // cycles longs ou courts mais réguliers : le terme est décalé d'autant
    decalage = st.lmp ? st.termeDecalage : decalageCycle(getAnalysis(st));
    lmp = plus(a.value, decalage); source = 'regles';
  }
  const neuve = !st.lmp;
  startPregnancy(lmp, source, decalage);
  if (decalage) await askInfo({ title: 'Terme ajusté', text: `Vos cycles ne durent pas 28 jours : Kiva a décalé le terme de ${Math.abs(decalage)} jours. Une échographie le précisera.` });
  if (neuve) {
    await demanderBebes();
    // après une perte, le contenu sur le bébé reste caché tant que la personne ne décide pas de le revoir
    if (getState().masquerBebe) {
      const c = await askChoice({ title: 'Images et conseils sur le bébé', text: 'Vous aviez choisi de ne plus les voir. Que préférez-vous maintenant ?', choices: ['Les garder cachés', 'Les revoir'] });
      if (c === 'Les revoir') setState({ masquerBebe: false });
    }
  }
  return true;
}
const BEBES: [string, number | null][] = [['Un bébé', 1], ['Des jumeaux', 2], ['Trois ou plus', 3], ['Je ne sais pas encore', null]];
async function demanderBebes() {
  const c = await askChoice({ title: 'Combien de bébés attendez-vous ?', choices: BEBES.map(([n]) => n) });
  if (c) setState({ bebes: BEBES.find(([n]) => n === c)![1] });
}
/** Menu « Modifier ma grossesse ». */
async function modifierGrossesse(router: Router) {
  if (!getState().lmp) { await askPregnancyDate(); return; }
  const c = await askChoice({ title: 'Ma grossesse', choices: ['Changer mes dates', 'Nombre de bébés', 'Elle est terminée ou notée par erreur'] });
  if (c === 'Changer mes dates') await askPregnancyDate();
  else if (c === 'Nombre de bébés') await demanderBebes();
  else if (c) await fermerGrossesse(router);
}

const SANS_DATE = 'Indiquez vos dates pour voir la semaine en cours.';
const boutonDates = () => { const b = document.createElement('button'); b.type = 'button'; b.dataset.nv = '1'; b.textContent = 'Indiquer mes dates'; b.style.cssText = 'border:0;background:#EA6122;border-radius:26px;min-height:52px;padding:0 20px;font-family:inherit;font-weight:800;font-size:19px;color:#FFFFFF;flex-shrink:0'; return b; };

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
  offs.push(intercept(btn, () => { void modifierGrossesse(router); }));
  // terme largement dépassé : on demande ce qu'il en est au lieu de continuer à compter
  const suite = document.createElement('div'); suite.dataset.nv = '1';
  suite.style.cssText = 'display:none;flex-direction:column;gap:8px;align-self:stretch';
  const suiteBtn = (label: string, fn: () => void) => { const b = btn.cloneNode(false) as HTMLButtonElement; b.textContent = label; b.style.alignSelf = 'stretch'; b.style.margin = '0'; suite.appendChild(b); offs.push(intercept(b, fn)); };
  suiteBtn('Mon bébé est né', () => { void babyIsBorn(); });
  suiteBtn('Ma grossesse s’est arrêtée', () => router.push('/perte', 'forward'));
  btn.after(suite); offs.push(() => { suite.remove(); btn.remove(); });
  const decouvrir = byText(root, 'a', /^Découvrir mon bébé/)[0];
  // l'image du fruit n'est montrée que lorsqu'elle correspond à la comparaison écrite
  const fruit = sizeLine?.previousElementSibling as HTMLElement | SVGElement | null | undefined;
  const FRUIT = /haricot/.test(txt(sizeLine ?? root)) ? 'haricot' : /plantain/.test(txt(sizeLine ?? root)) ? 'plantain' : 'ananas';
  const mouv = cards.find((c) => /^Ses mouvements/.test(txt(c)))?.querySelectorAll('span span')[1] as HTMLElement | undefined;
  const bebeImg = root.querySelector<HTMLElement>('[alt^="Illustration du bébé"],[aria-label^="Illustration du bébé"]');
  // le bébé et le ventre changent chaque semaine : le dessin de la semaine est posé à la place exacte de celui de la maquette
  const bebe = document.createElement('img'); bebe.dataset.nv = '1'; bebe.draggable = false;
  if (bebeImg) { bebe.style.cssText = bebeImg.style.cssText; bebe.style.width = bebe.style.height = '196px'; bebeImg.after(bebe); bebeImg.style.visibility = 'hidden'; bebeImg.setAttribute('aria-hidden', 'true'); }
  const mere = bebeImg?.parentElement?.querySelector<HTMLImageElement>('img[width="132"]');
  const mere0 = mere?.getAttribute('src') ?? '';
  offs.push(() => { bebe.remove(); if (bebeImg) { bebeImg.style.visibility = ''; bebeImg.removeAttribute('aria-hidden'); } if (mere) mere.src = mere0; });
  const lire = blocLectures(router); cards.at(-1)?.after(lire.el); offs.push(() => lire.el.remove());

  const render = () => {
    const st = getState();
    const p = getPregnancy(st);
    lire.render();
    bebe.style.display = p && !p.overdue && !st.masquerBebe ? '' : 'none';
    const sizeEl = sizeLine?.parentElement as HTMLElement | undefined;
    // compteur de la valise : toujours le vrai, même sans date ou après le terme
    const v = valCard ? ([...valCard.querySelectorAll('span span')] as HTMLElement[]) : null;
    if (v?.[1]) v[1].textContent = `${st.valise.length} élément${st.valise.length > 1 ? 's' : ''} sur ${VALISE_N} prêts`;
    suite.style.display = p?.termePasse ? 'flex' : 'none';
    if (decouvrir) setShown(decouvrir, !!p && !p.overdue && !p.tresTot);
    if (!p || p.overdue) {
      h1.firstChild!.textContent = 'Votre grossesse '; if (sa) setShown(sa, false);
      sub.textContent = p ? 'La date du terme est passée. Avez-vous accouché ? Si vous êtes toujours enceinte, contactez votre maternité aujourd’hui.' : 'Indiquez la date pour voir les semaines';
      btn.textContent = p ? 'Modifier ma grossesse' : 'Indiquer mes dates';
      sp.forEach((c) => { c.textContent = '–'; c.style.cssText = css.off; });
      if (sizeEl) setShown(sizeEl, false);
      return;
    }
    const w = p.weeks, s = semaine(w);
    if (sa) setShown(sa, !p.tresTot);
    h1.firstChild!.textContent = p.tresTot ? 'Moins de 4 semaines ' : `${w} semaines `;
    // un terme donné par un soignant ou une échographie est une date ; celui de Kiva reste un mois
    const terme = st.termeSource === 'soignant' || st.termeSource === 'echographie' ? `terme : ${fmtDate(p.dueDate)} ${p.dueDate.slice(0, 4)}` : `terme estimé : ${monthYear(p.dueDate)}`;
    sub.textContent = p.termePasse ? 'Le terme est dépassé. Contactez votre maternité aujourd’hui pour un contrôle.'
      : [p.days && !p.tresTot ? `et ${nJours(p.days)}` : '', `${TRIM[p.trimester]} trimestre`, terme, st.bebes === 2 ? 'jumeaux' : st.bebes ? (st.bebes > 2 ? 'trois bébés ou plus' : '') : ''].filter(Boolean).join(' · ');
    btn.textContent = 'Modifier ma grossesse';
    const start = Math.min(36, Math.max(4, w - 3));
    sp.forEach((c, i) => { c.textContent = String(start + i); c.style.cssText = start + i === w ? css.on : css.off; });
    if (sizeEl) setShown(sizeEl, !p.tresTot);
    if (fruit) setShown(fruit as HTMLElement, s.comme.includes(FRUIT));
    if (mouv) mouv.textContent = w < 18 ? 'Souvent ressentis entre 18 et 22 SA' : w < MOUVEMENTS_DES ? 'Vous commencez à les sentir' : 'Notez-les chaque jour dans « Mon suivi »';
    bebe.src = enUrl(dessinBebe(w, st.bebes ?? 1)); bebe.alt = `Illustration du bébé à ${w} semaines`;
    // au premier trimestre, le ventre ne se voit pas encore : dessin de la maquette
    if (mere && w >= 14) mere.src = enUrl(avecVentre(w >= 28 ? mere36 : mere22, w, st.bebes ?? 1));
    if (sizeLine) sizeLine.innerHTML = `Environ <b>${s.taille}</b>, comme ${s.comme}<br>Poids : <b>${s.poids}</b>${(st.bebes ?? 1) > 1 ? '<br>Repères pour un seul bébé' : ''}`;
    // carte 1 : prochain rendez-vous noté, sinon suggestion de la semaine (3e trimestre : la valise, avec son vrai compteur)
    const next = st.rdv.filter((r) => !r.fait && r.date >= iso(today())).sort((a, b) => a.date.localeCompare(b.date))[0];
    const [t1, t2] = [...(suiviCard?.querySelectorAll('span span') ?? [])] as HTMLElement[];
    if (t1 && t2) { t1.textContent = next ? next.titre : p.tresTot ? 'Premier rendez-vous' : s.titreCarte; t2.textContent = next ? fmtDate(next.date) : p.tresTot ? 'À prendre dès maintenant' : s.sousCarte; }
  };
  // depuis l'accueil, on regarde toujours la semaine en cours
  for (const a of all(root, 'a[href^="/grossesse/"]')) { const h = () => { if (getState().semaineVue !== null) setState({ semaineVue: null }); }; a.addEventListener('click', h, true); offs.push(() => a.removeEventListener('click', h, true)); }
  render();
  offs.push(subscribe(render));
  return OFF(offs);
};

export const VALISE_N = 10;

/** « Votre bébé » : taille, poids, semaines restantes de la semaine regardée. */
const BebeContenu: Behavior = (root, { router }) => {
  // repères de la maquette, trouvés une seule fois (ils peuvent ensuite afficher « – »)
  const stat = (label: RegExp) => all(root, 'span').find((x) => label.test(txt(x)))?.previousElementSibling as HTMLElement | null | undefined;
  const [vTaille, vPoids, vReste] = [stat(/^Taille$/), stat(/^Poids$/), stat(/^Semaines restantes$/)];
  const infos = all(root, 'a').filter((a) => /^Son (visage|ouïe)/.test(txt(a)));
  const lien = byText(root, 'a', /^Cette semaine pour vous/)[0];
  const img = root.querySelector<HTMLImageElement>('img[alt^="Illustration"]');
  const dates = boutonDates(); root.querySelector('h1')!.parentElement!.after(dates);
  // image de la semaine, posée exactement sur le cercle de l'illustration principale
  const cadre = document.createElement('div'); cadre.dataset.nv = '1';
  cadre.style.cssText = 'position:absolute;left:50%;top:61px;width:292px;height:292px;margin-left:-146px;display:none';
  const dessin = document.createElement('img'); dessin.alt = ''; dessin.draggable = false; dessin.style.cssText = 'display:block;width:100%;height:100%';
  cadre.appendChild(dessin); img?.after(cadre);
  const render = () => {
    const w = weekShown(), p = getPregnancy();
    dates.style.display = w === null ? '' : 'none';
    infos.forEach((a) => setShown(a, w !== null)); if (lien) setShown(lien, w !== null);
    if (w === null) {
      const t = root.querySelector('h1')!; t.textContent = 'Votre bébé'; if (t.nextElementSibling) t.nextElementSibling.textContent = SANS_DATE;
      for (const v of [vTaille, vPoids, vReste]) if (v) v.textContent = '–';
      cadre.style.display = 'none'; img?.setAttribute('alt', 'Illustration d’un bébé');
      return;
    }
    const s = semaine(w), r = reperesBebe(w);
    const cache = getState().masquerBebe; cadre.style.display = cache ? 'none' : 'block'; if (img) img.style.visibility = cache ? 'hidden' : ''; if (!cache) dessin.src = enUrl(dessinBebe(w, getState().bebes ?? 1));
    infos.forEach((a) => { const d = a.querySelectorAll('span span')[1] as HTMLElement | undefined; if (d) d.textContent = /visage/.test(txt(a)) ? r.visage[0] : r.ouie[0]; });
    const h1 = root.querySelector('h1'); if (h1) { h1.textContent = `Votre bébé à ${w} SA`; if (h1.nextElementSibling) h1.nextElementSibling.textContent = s.bebe; }
    if (vTaille) vTaille.textContent = s.taille;
    if (vPoids) vPoids.textContent = s.poids;
    if (vReste) vReste.textContent = p ? String(Math.max(0, 40 - w)) : '–';
    if (img) img.setAttribute('alt', `Illustration du bébé à ${w} semaines`);
  };
  render();
  // « Son visage » et « Son ouïe » : une courte explication (texte d'exemple, estimations)
  const offs = [subscribe(render), () => { dates.remove(); cadre.remove(); }];
  offs.push(intercept(dates, () => { void askPregnancyDate(); }));
  const INFO: [RegExp, string][] = [
    [/^Son visage/, 'Son visage'], [/^Son ouïe/, 'Son ouïe'],
  ];
  for (const a of all(root, 'a')) { const m = INFO.find(([re]) => re.test(txt(a))); if (m) offs.push(intercept(a, () => { const r = reperesBebe(weekShown() ?? 20); void askInfo({ title: m[1], text: `${m[1] === 'Son visage' ? r.visage[1] : r.ouie[1]}\n\nTexte d’exemple, non validé par un professionnel de santé.` }); })); }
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
  const zone = tabs[0].parentElement as HTMLElement;
  const dates = boutonDates(); zone.before(dates);
  // la page suit la semaine choisie ; sans date connue, on la demande au lieu d'en inventer une
  const contenu = () => { const w = weekShown(); return w === null ? null : semaine(w); };
  const show = () => {
    // la page reste en mémoire quand on revient en arrière : la semaine est relue à chaque affichage
    const s = contenu();
    dates.style.display = s ? 'none' : '';
    setShown(zone, !!s); cards.forEach((c) => setShown(c, !!s));
    if (p) p.textContent = s ? `Votre corps à ${s.sa} SA.` : SANS_DATE;
    if (!s) return;
    const list = [s.corps, s.conseils, s.demander][on];
    tabs.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === on)); b.style.cssText = i === on ? onCss : offCss; });
    cards.forEach((c, i) => { const [a, b] = [...c.querySelectorAll('span span')] as HTMLElement[]; a.textContent = list[i][0]; b.textContent = list[i][1]; });
  };
  show();
  const offs = tabs.map((b, i) => intercept(b, () => { on = i; show(); }));
  offs.push(subscribe(show), () => dates.remove());
  offs.push(intercept(dates, () => { void askPregnancyDate(); }));
  // toucher une carte : l'article correspondant s'il existe, sinon l'explication complète de la carte
  const ART: Record<string, string> = { 'Jambes lourdes': 'jambes-lourdes', 'Bien manger': 'fer', 'Mieux dormir': 'sommeil', Sommeil: 'sommeil', Boire: 'hydratation', Valise: 'valise', Repos: 'sommeil', 'Premier rendez-vous': 'cpn', Examens: 'cpn',
    'Moustiquaire': 'paludisme-grossesse', 'Prévention du paludisme': 'paludisme-grossesse', 'Fer et acide folique': 'anemie-grossesse', 'Dépistages': 'depistages-grossesse', 'Compter les mouvements': 'mouvements', 'Une alimentation variée': 'manger-enceinte',
    'Cuissons sûres': 'aliments-eviter', 'Boire de l’eau propre': 'eau-propre', 'Signes du travail': 'plan-naissance', 'Préparer le transport': 'plan-naissance', 'Se préparer à allaiter': 'allaitement-exclusif', 'La valise': 'valise', 'Médicaments et plantes': 'plantes-remedes', 'Nausées': 'nausees', 'Nausées fortes': 'nausees', Paludisme: 'paludisme-grossesse', Tension: 'tension-grossesse', Anémie: 'anemie-grossesse', Fer: 'anemie-grossesse', Mouvements: 'mouvements', Allaitement: 'allaitement-exclusif', Transport: 'plan-naissance', Départ: 'plan-naissance', 'Début du travail': 'plan-naissance', 'Lieu d’accouchement': 'plan-naissance', 'Souffle': 'sommeil', 'Un rendez-vous régulier': 'cpn' };
  offs.push(...cards.map((c, i) => intercept(c, () => {
    const [a, b] = [...c.querySelectorAll('span span')].map((x) => txt(x));
    const plus = ((s) => s && [s.corps, s.conseils, s.demander][on][i]?.[2])(contenu());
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

/** Un rendez-vous vient d'être noté : on propose le rappel une seule fois, sans l'imposer. */
async function proposerRappel() {
  if (getState().rappels[KEYS.rdv]) { await syncNotifications(); return; }
  if (KEYS.rdv in getState().rappels) return; // déjà refusé ou éteint : on n'insiste pas
  const c = await askChoice({ title: 'Vous prévenir la veille ?', text: 'Le message reste discret : il ne dit pas de quel rendez-vous il s’agit.', choices: ['Oui, me prévenir', 'Non merci'] });
  const oui = c === 'Oui, me prévenir';
  if (oui && !(await askNotificationPermission())) { showToast('Autorisez les notifications dans les réglages du téléphone'); return; }
  setState({ rappels: { ...getState().rappels, [KEYS.rdv]: oui } });
  if (oui) { await syncNotifications(); showToast('Kiva vous préviendra la veille'); }
}
const ajouterMesure = (m: { kg?: number; sys?: number; dia?: number }) => setState({ mesuresMere: [...getState().mesuresMere, { id: Date.now(), date: iso(today()), kg: m.kg ?? null, sys: m.sys ?? null, dia: m.dia ?? null }] });
async function noterPoids() {
  const v = await askText({ title: 'Votre poids', placeholder: 'En kilos, par exemple 64,5', ok: 'Enregistrer' });
  if (v === null) return;
  const kg = lireNombre(v, 30, 250);
  if (kg === null) { showToast('Entrez un poids entre 30 et 250 kg'); return; }
  ajouterMesure({ kg });
}
async function noterTension(router: Router) {
  const v = await askText({ title: 'Votre tension', text: 'Les deux chiffres donnés par l’appareil ou par le soignant.', placeholder: 'Par exemple 12/8 ou 120/80', ok: 'Enregistrer' });
  if (v === null) return;
  const t = lireTension(v);
  if (!t) { showToast('Écrivez les deux chiffres, par exemple 12/8'); return; }
  ajouterMesure({ sys: t[0], dia: t[1] });
  await alerterTension(t[0], t[1], router);
}
async function voirMesures() {
  const l = [...getState().mesuresMere].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const c = await askChoice({ title: 'Vos mesures', text: l.slice(0, 20).map((m) => `${fmtDate(m.date)} : ${m.kg !== null ? fmtKg(m.kg) : `${m.sys}/${m.dia}`}`).join('\n'), choices: ['Fermer', 'Supprimer la dernière'] });
  if (c === 'Supprimer la dernière') { setState({ mesuresMere: getState().mesuresMere.filter((m) => m.id !== l[0].id) }); showToast('Mesure supprimée'); }
}
const noterMouvements = (etat: 'habituel' | 'moins') => { const t = iso(today()); setState({ mouvements: [...getState().mouvements.filter((m) => m.date !== t), { date: t, etat }].slice(-120) }); };
async function alerterMouvements(router: Router) {
  const c = await askChoice({ title: 'À voir maintenant', text: 'Un bébé qui bouge moins que d’habitude doit être contrôlé sans attendre, de jour comme de nuit. Allez à la maternité maintenant. Si vous ne pouvez pas vous déplacer, appelez le 118.\n\nTexte d’exemple, non validé par un professionnel de santé.', choices: ['Appeler le 118', 'Voir les signes à surveiller', 'J’ai compris'] });
  if (c === 'Appeler le 118') window.location.href = 'tel:118';
  if (c === 'Voir les signes à surveiller') router.push('/aide/signes', 'forward');
}

/** Mon suivi : rendez-vous et questions saisis par vous [NOUVEAU]. */
const Suivi: Behavior = (root, { router }) => {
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
  // [NOUVEAU] la santé de la mère : poids, tension, mouvements du bébé
  const sante = document.createElement('div'); sante.dataset.nv = '1'; sante.style.cssText = 'display:contents'; ul.parentElement!.insertBefore(sante, ul); offs.push(() => sante.remove());
  const renderSante = () => {
    const st = getState(), p = getPregnancy(st), t = iso(today());
    if (!p) { sante.replaceChildren(); return; }
    const dernier = <T,>(f: (m: (typeof st.mesuresMere)[number]) => T | null) => [...st.mesuresMere].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).filter((m) => f(m) !== null).at(-1);
    const kg = dernier((m) => m.kg), ta = dernier((m) => m.sys), jour = st.mouvements.find((m) => m.date === t);
    const lignes = [kg ? `Poids : ${fmtKg(kg.kg!)} le ${fmtDate(kg.date)}` : 'Poids : pas encore noté', ta ? `Tension : ${ta.sys}/${ta.dia} le ${fmtDate(ta.date)}` : 'Tension : pas encore notée'];
    const cartes = [carte({ bg: '#D6EBFC', titre: 'Votre santé', texte: lignes.join('\n'), boutons: [['Noter mon poids', () => { void noterPoids(); }], ['Noter ma tension', () => { void noterTension(router); }], ...(st.mesuresMere.length ? [['Voir tout', () => { void voirMesures(); }] as [string, () => void]] : [])] })];
    if (p.weeks >= MOUVEMENTS_DES && !p.overdue && !st.masquerBebe) cartes.push(carte({ bg: '#FFDAD9', titre: 'Bouge-t-il comme d’habitude aujourd’hui ?', texte: jour ? (jour.etat === 'habituel' ? 'Noté aujourd’hui : comme d’habitude.' : 'Noté aujourd’hui : moins que d’habitude. Il faut consulter maintenant.') : undefined, boutons: [['Comme d’habitude', () => noterMouvements('habituel')], ['Moins, ou pas du tout', () => { noterMouvements('moins'); void alerterMouvements(router); }]] }));
    sante.replaceChildren(...cartes);
  };
  renderSante(); offs.push(subscribe(renderSante));
  render(); offs.push(subscribe(render));
  // [NOUVEAU] grossesses précédentes : chacune garde ses dates, ses rendez-vous et ses questions
  const passees = getState().grossesses;
  if (passees.length && qCard) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.nv = '1'; b.textContent = 'Mes grossesses précédentes';
    b.style.cssText = 'border:0;background:#FFFFFF;border-radius:24px;min-height:48px;padding:0 16px;font-family:inherit;font-weight:800;font-size:14px;color:#121F49;align-self:flex-start;flex-shrink:0';
    qCard.after(b); offs.push(() => b.remove());
    const jour = (d: string) => `${fmtDate(d)} ${d.slice(0, 4)}`;
    offs.push(intercept(b, () => { void askInfo({ title: 'Mes grossesses précédentes', text: getState().grossesses.map((g) => [`Du ${jour(g.lmp)} au ${jour(g.fin)}`, ...g.rdv.map((r) => `${jour(r.date)} : ${r.titre}`), ...(g.mesures ?? []).map((m) => `${jour(m.date)} : ${m.kg !== null ? fmtKg(m.kg) : `${m.sys}/${m.dia}`}`), ...g.questions].join('\n')).join('\n\n') }); }));
  }
  if (add) offs.push(intercept(add, async () => {
    const titre = await askText({ title: 'Rendez-vous ou examen', placeholder: 'Par exemple : échographie, consultation du 6e mois' });
    if (!titre) { if (titre === '') showToast('Écrivez un titre'); return; }
    const d = await askDate({ title: 'Date du rendez-vous', ok: 'Enregistrer' });
    if (d === null || d === 'alt') return;
    const r: Rdv = { id: Date.now(), titre, date: d.value, fait: d.value < iso(today()) };
    setState({ rdv: [...getState().rdv, r] });
    if (!r.fait) await proposerRappel();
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
