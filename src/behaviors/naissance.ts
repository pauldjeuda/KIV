import { uneFois } from './saisie';
import { endPregnancy, getState, setFiches, setState, subscribe } from '../data/store';
import { afficher, ageCorrige, autresSuivis, clore, nomEnfant, nouveauxEnfants } from '../domain/enfants';
import { controleNaissance, termeSiPremature } from '../domain/pregnancy';
import { jourMois } from '../domain/resume';
import { gap } from '../domain/periods';
import { syncNotifications } from '../data/notifs';
import { askChoice, askConfirm, askDate, askInfo, askText } from '../components/prompt';
import { KEYS } from '../domain/reminders';
import { showToast } from '../components/toast';
import { iso, today } from '../data/dates';
import { ago, dayOfLife, fmtDuration, lastOf, summary, type BabyLog, type LogKind, type Mood } from '../domain/baby';
import { all, byText, carte, intercept, setShown, txt, type Behavior, type Router } from './dom';
import { prochain } from '../domain/carnet';
import { proposerAide } from './alertes';
import { blocLectures } from './lectures';
import { carteSante } from './sante';
import { SUITES_NAISSANCE } from '../domain/seuils';
import { tranche } from '../content/ages';
import { ageDessin, dessinEnfant } from '../illustrations/enfant';
import { enUrl } from '../illustrations/bebe';
import { signesDe, type Onglet, type Signe } from '../content/signes';

const OFF = (offs: (() => void)[]) => () => offs.forEach((f) => f());
const pad = (n: number) => String(n).padStart(2, '0');
const nowIso = () => { const d = new Date(); return `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const cards = (root: HTMLElement) => all(root, 'a').filter((a) => a.querySelectorAll('span span').length >= 2);
const nv = (label: string) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.nv = '1'; b.textContent = label; b.style.cssText = 'border:0;background:#FFFFFF;border-radius:20px;min-height:44px;padding:0 16px;font-family:inherit;font-weight:800;font-size:14px;color:#121F49;align-self:flex-start;margin-top:6px'; return b; };

/** Date de naissance (jamais dans le futur). Avec une grossesse suivie, une date impossible est signalée avant d'être gardée. */
export async function askBirth(): Promise<string | null> {
  const t = iso(today());
  for (;;) {
    const d = await askDate({ title: 'Date de naissance du bébé', max: t, ok: 'Enregistrer' });
    if (d === null || d === 'alt') return null;
    const v = controleNaissance(getState().lmp, d.value, t);
    if (v === 'ok') return d.value;
    if (v === 'futur') { showToast('Cette date n’est pas encore passée'); continue; }
    const c = await askChoice({ title: 'Vérifiez cette date', text: v === 'trop-tot' ? 'D’après vos dates de grossesse, cette naissance serait avant 22 semaines.' : 'D’après vos dates de grossesse, cette naissance serait après 45 semaines.', choices: ['Changer la date', 'Garder cette date'] });
    if (c === null) return null;
    if (c === 'Garder cette date') return d.value;
  }
}
/** « Mon bébé est né » : la grossesse est rangée dans son dossier, et chaque bébé a sa propre fiche. Les aînés gardent la leur. */
export async function babyIsBorn(): Promise<boolean> {
  const d = await askBirth(); if (!d) return false;
  const st = getState();
  let n = 1;
  if ((st.bebes ?? 1) > 1) {
    const c = await askChoice({ title: 'Combien d’enfants suivre dans Kiva ?', text: 'Chaque enfant a son carnet : vaccins, poids, taille et visites.', choices: ['Un', 'Deux', 'Trois'] });
    if (c === null) return false;
    n = ['Un', 'Deux', 'Trois'].indexOf(c) + 1;
  }
  const terme = termeSiPremature(st.lmp, d);
  endPregnancy(d, 'naissance');
  setFiches(nouveauxEnfants(getState(), d, terme, n, Date.now()));
  setState({ mode: 'naissance', allaitement: null });
  return true;
}
/** Arrête le suivi de l'enfant affiché. Après un décès, tout s'arrête en une fois : vaccins, rappels, images. */
async function arreterSuivi(router: Router) {
  const c = await askChoice({ title: 'Arrêter le suivi de cet enfant', text: 'Sa fiche ne sera plus affichée et ses rappels s’arrêtent.', choices: ['Mon enfant est décédé', 'Une autre raison'] });
  if (c === null) return;
  if (c === 'Une autre raison') { finSuivi('autre'); showToast('Suivi arrêté'); return; }
  await decesEnfant(router);
}
/** Vrai s'il reste un enfant suivi. */
function finSuivi(raison: 'deces' | 'autre'): boolean {
  setFiches(clore(getState(), raison));
  const reste = !!getState().naissance;
  if (!reste) setState({ mode: getState().mode === 'naissance' ? 'cycle' : getState().mode, rappels: { ...getState().rappels, [KEYS.vaccins]: false } });
  return reste;
}
async function decesEnfant(router: Router) {
  const t = iso(today());
  const d = await askDate({ title: 'Nous sommes désolées', text: 'Si vous le souhaitez, indiquez la date. Le suivi de votre enfant et ses rappels vont s’arrêter.', max: t, min: getState().naissance ?? undefined, alt: 'Je préfère ne pas préciser', ok: 'Continuer' });
  if (d === null) return;
  const reste = finSuivi('deces');
  // un autre enfant est encore suivi (des jumeaux par exemple) : son suivi et ses images restent
  setState({ perte: { date: d === 'alt' ? t : d.value, imprecise: d === 'alt', type: 'enfant' }, ...(reste ? {} : { masquerBebe: true }) });
  router.push('/perte/ressenti', 'forward');
}
/** Menu « Mes enfants » : changer de fiche, donner un prénom, ajouter un enfant, arrêter un suivi. */
export async function menuEnfants(router: Router) {
  const st = getState(), autres = autresSuivis(st);
  const voir = autres.map((e) => `Voir ${nomEnfant(e)}`);
  const c = await askChoice({ title: 'Mes enfants', text: st.naissance ? `Fiche affichée : ${nomEnfant(st)}.` : undefined, choices: [...voir, ...(st.naissance ? ['Donner un prénom', 'Ajouter un enfant', 'Arrêter le suivi de cet enfant'] : ['Ajouter un enfant'])] });
  if (c === null) return;
  if (voir.includes(c)) { setFiches(afficher(getState(), autres[voir.indexOf(c)].enfantId)); return; }
  if (c === 'Donner un prénom') { const v = await askText({ title: 'Prénom ou surnom', initial: st.enfantNom, placeholder: 'Il reste sur ce téléphone', ok: 'Enregistrer' }); if (v !== null) setState({ enfantNom: v.slice(0, 30) }); return; }
  if (c === 'Ajouter un enfant') {
    const d = await askDate({ title: 'Date de naissance de l’enfant', max: iso(today()), ok: 'Enregistrer' });
    if (d && d !== 'alt') setFiches(nouveauxEnfants(getState(), d.value, null, 1, Date.now()));
    return;
  }
  await arreterSuivi(router);
}

const PostAccueil: Behavior = (root, { router }) => {
  const h1 = root.querySelector('h1')!;
  const btn = nv('Indiquer la date de naissance'); h1.parentElement!.after(btn);
  const tc = cards(root).find((a) => /^Tétées et couches/.test(txt(a)));
  const offs = [intercept(btn, async () => { const d = await askBirth(); if (d) setState({ naissance: d }); })];
  // l'image suit l'âge : la mère et son bébé jusqu'à 4 mois (maquette), puis l'enfant qui grandit
  const img = root.querySelector<HTMLImageElement>('img[alt="Une mère et son bébé"]');
  const dessinMere = img?.getAttribute('src') ?? '', cssMere = img?.style.cssText ?? '';
  const ALT = { 'nouveau-ne': 'Une mère et son bébé', bebe: 'Un bébé sur le ventre relève la tête', assis: 'Un bébé assis joue avec une balle', marche: 'Un petit enfant debout ouvre les bras', grand: 'Un enfant debout tient un livre' };
  const visite = cards(root).find((a) => /^Visite de la première semaine/.test(txt(a)));
  if (visite) offs.push(intercept(visite, () => router.push('/naissance/carnet', 'forward')));
  const age = document.createElement('div'); age.dataset.nv = '1'; age.style.cssText = 'display:contents';
  const lire = blocLectures(router);
  // [NOUVEAU] une fiche par enfant, et le retour des règles
  const enfants = nv('Mes enfants'); btn.after(enfants); offs.push(intercept(enfants, () => { void menuEnfants(router); }), () => { enfants.remove(); btn.remove(); });
  const suites = carte({ bg: '#FFEBC7', titre: 'Allaitement et retour des règles', texte: 'Vos saignements des premières semaines se notent avec le « + ». Ils ne comptent pas comme des règles.', boutons: [['En savoir plus', () => { void import('./situations').then((m) => m.choisirAllaitement()); }]] });
  const premat = document.createElement('p'); premat.dataset.nv = '1'; premat.style.cssText = 'margin:0;font-size:14px;line-height:1.45;color:#365766'; enfants.after(premat);
  offs.push(() => { suites.remove(); premat.remove(); });
  // [NOUVEAU] carte « Carnet de santé » : vaccins, poids, taille
  let sousCarnet: Element | undefined;
  if (tc) {
    const cc = tc.cloneNode(true) as HTMLElement; cc.dataset.nv = '1'; cc.removeAttribute('href');
    const [a, b] = cc.querySelectorAll('span span'); a.textContent = 'Carnet de santé'; sousCarnet = b;
    tc.after(cc); cc.after(suites); offs.push(() => cc.remove());
    offs.push(intercept(cc, () => router.push('/naissance/carnet', 'forward')));
  }
  const dernier = cards(root).at(-1);
  // la tension peut encore monter après l'accouchement : elle se note ici pendant 8 semaines
  const mereSante = document.createElement('div'); mereSante.dataset.nv = '1'; mereSante.style.cssText = 'display:contents';
  cards(root)[0]?.after(mereSante); offs.push(() => mereSante.remove());
  if (dernier) { dernier.after(lire.el); tc?.before(age); offs.push(() => { lire.el.remove(); age.remove(); }); }
  const render = () => {
    const st = getState();
    lire.render();
    const t0 = iso(today()), jours = st.naissance ? dayOfLife(st.naissance, t0) : 0, nom = st.enfantNom || 'votre bébé';
    // au-delà de trois mois, on compte en mois
    h1.textContent = !st.naissance ? 'Votre bébé' : jours <= 90 ? `Jour ${jours} avec ${nom}` : `${Math.floor(jours / 30.44)} mois avec ${nom}`;
    mereSante.replaceChildren(...(st.naissance && gap(t0, st.naissance) <= SUITES_NAISSANCE ? [carteSante(router)] : []));
    if (tc) setShown(tc, !st.naissance || jours <= 731); // le journal des tétées n'a plus de sens après deux ans
    if (visite) setShown(visite, !st.naissance || jours <= 14);
    const mois = jours / 30.44;
    if (img) {
      const d = st.naissance && !st.masquerBebe ? dessinEnfant(mois) : null;
      img.src = d ? enUrl(d) : dessinMere; img.style.cssText = cssMere;
      if (d) Object.assign(img.style, { left: '46px', top: '40px', width: '298px', height: '259px' });
      img.alt = ALT[d ? ageDessin(mois) : 'nouveau-ne'];
    }
    const tr = st.naissance ? tranche(jours - 1, st.enfantTerme ? gap(t0, st.enfantTerme) : null, st.allaitement !== 'non') : null;
    age.replaceChildren(...(tr ? [carte({ bg: '#D6EBFC', sur: tr.titre.toUpperCase(), titre: tr.phrase, texte: 'Chaque enfant avance à son rythme.', boutons: [['Repas', 'repas'], ['Sommeil', 'sommeil'], ['Éveil', 'eveil']].map(([n, k]) => [n, () => { void askInfo({ title: `${n} · ${tr.titre}`, text: `${tr[k as 'repas' | 'sommeil' | 'eveil']}\n\nTexte d’exemple, non validé par un professionnel de santé.` }); }] as [string, () => void]) })] : []));
    const autres = autresSuivis(st).length;
    enfants.textContent = autres ? `Mes enfants (${autres + 1})` : 'Mes enfants';
    premat.style.display = st.enfantTerme ? '' : 'none';
    if (st.enfantTerme) {
      const c = ageCorrige(st.enfantTerme, t0);
      premat.textContent = `Né avant terme (terme prévu le ${jourMois(st.enfantTerme)}). ${c >= 1 ? `Âge corrigé : environ ${c} semaine${c > 1 ? 's' : ''}.` : 'L’âge corrigé se compte à partir de cette date.'}`;
    }
    suites.style.display = st.naissance && gap(t0, st.naissance) <= 365 ? 'flex' : 'none';
    btn.textContent = st.naissance ? 'Changer la date de naissance' : 'Indiquer la date de naissance';
    const sub = tc?.querySelectorAll('span span')[1];
    const t = lastOf(st.bebeLog, 'tetee');
    if (sub) sub.textContent = t ? `Dernière tétée ${ago(t.at, nowIso())}` : 'Aucune tétée notée';
    const pv = st.naissance ? prochain(st.naissance, st.vaccins, iso(today())) : null;
    if (sousCarnet) sousCarnet.textContent = pv ? `Prochain vaccin : ${pv.groupe.titre.toLowerCase()}` : st.naissance ? 'Vaccins, poids et taille' : 'Vaccins, poids et visites';
  };
  render(); offs.push(subscribe(render));
  return OFF(offs);
};

const TITLE: Record<LogKind, string> = { tetee: 'Tétée', couche: 'Couche', sommeil: 'Sommeil' };
const dayLabel = (at: string) => { const d = at.slice(0, 10), t = iso(today()); const y = iso(new Date(today().getTime() - 86400000)); const h = `${at.slice(11, 13)} h ${at.slice(14, 16)}`; return d === t ? h : d === y ? `Hier, ${h}` : `${d.slice(8, 10)}/${d.slice(5, 7)}, ${h}`; };

/** Tétées, couches, sommeil : ajout horodaté et historique. */
const PostBebe: Behavior = (root) => {
  const st0 = getState(), d0 = st0.naissance && !st0.masquerBebe ? dessinEnfant(gap(iso(today()), st0.naissance) / 30.44) : null;
  const im = root.querySelector<HTMLImageElement>('img[src*="PostBebe-1"], img'); // le bébé de la maquette, remplacé quand l'enfant grandit
  const src0 = im?.getAttribute('src'); if (im && d0) { im.src = enUrl(d0); im.style.objectFit = 'contain'; }
  const rows = cards(root);
  const tpl = rows[0].cloneNode(true) as HTMLElement;
  const host = rows[0].parentElement!;
  const addA = byText(root, 'a', /^Ajouter une tétée/)[0];
  const stats = all(root, 'span').filter((s) => !s.children.length);
  const [vT, vC, vS] = ['Tétées', 'Couches', 'Sommeil'].map((l) => stats.find((s) => txt(s) === l)!.previousElementSibling as HTMLElement);
  const list = document.createElement('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:10px';
  rows[0].before(list); rows.forEach((r) => r.remove());
  const adds = [addA, addA.cloneNode(true) as HTMLElement, addA.cloneNode(true) as HTMLElement];
  addA.after(adds[1]); adds[1].after(adds[2]);
  const setLabel = (a: HTMLElement, label: string) => { const n = [...a.childNodes].find((c) => c.nodeType === 3); if (n) n.textContent = label; };
  setLabel(adds[0], 'Ajouter une tétée'); setLabel(adds[1], 'Ajouter une couche'); setLabel(adds[2], 'Ajouter un sommeil');
  const offs: (() => void)[] = [];
  const add = async (kind: LogKind) => {
    const log: BabyLog = { id: Date.now(), kind, at: nowIso() };
    if (kind === 'sommeil') {
      const m = await askText({ title: 'Durée du sommeil', placeholder: 'En minutes, par exemple 90', ok: 'Enregistrer' });
      if (m === null) return;
      const n = parseInt(m, 10);
      if (!(n > 0 && n <= 1440)) { showToast('Entrez une durée en minutes (entre 1 et 1440)'); return; }
      log.min = n;
    } else {
      const note = await askText({ title: kind === 'tetee' ? 'Tétée' : 'Couche', placeholder: kind === 'tetee' ? 'Sein gauche, droit, durée… (facultatif)' : 'Mouillée, sale… (facultatif)', ok: 'Enregistrer' });
      if (note === null) return;
      if (note) log.note = note;
    }
    setState({ bebeLog: [...getState().bebeLog, log] });
  };
  adds.forEach((a, i) => offs.push(intercept(a, () => { void add((['tetee', 'couche', 'sommeil'] as const)[i]); })));
  const render = () => {
    const st = getState(), s = summary(st.bebeLog, iso(today()));
    vT.textContent = String(s.tetees); vC.textContent = String(s.couches); vS.textContent = s.sommeilMin ? fmtDuration(s.sommeilMin) : '0 h';
    list.innerHTML = '';
    const rowsData = [...st.bebeLog].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15);
    if (!rowsData.length) { const p = document.createElement('p'); p.style.cssText = 'margin:0;font-size:14px;line-height:1.5'; p.textContent = 'Rien de noté pour l’instant.'; list.appendChild(p); }
    for (const l of rowsData) {
      const r = tpl.cloneNode(true) as HTMLElement; r.removeAttribute('href');
      const [t, d] = r.querySelectorAll('span span') as unknown as HTMLElement[];
      t.textContent = TITLE[l.kind]; d.textContent = `${dayLabel(l.at)}${l.min ? ` · ${fmtDuration(l.min)}` : ''}${l.note ? ` · ${l.note}` : ''}`;
      r.querySelectorAll(':scope > svg').forEach((x) => x.remove());
      const del = document.createElement('button'); del.type = 'button'; del.textContent = 'Supprimer'; del.dataset.nv = '1';
      del.style.cssText = 'border:0;background:#FFFFFF;border-radius:14px;min-height:44px;padding:0 12px;font-weight:800;font-size:13px;color:#121F49;margin-left:auto';
      del.onclick = (e) => { e.preventDefault(); e.stopPropagation(); setState({ bebeLog: getState().bebeLog.filter((x) => x.id !== l.id) }); };
      r.appendChild(del); list.appendChild(r);
    }
  };
  void host; render(); offs.push(subscribe(render), () => { if (im && src0) { im.src = src0; im.style.objectFit = ''; } });
  return OFF(offs);
};

const MOODS: Mood[] = ['sereine', 'fatiguee', 'triste', 'inquiete'];
const MOOD_CARD: Record<Mood, [string, string]> = {
  sereine: ['Prenez soin de ce moment', 'Un temps de repos vous aide à tenir'],
  fatiguee: ['La fatigue est fréquente', 'Demandez un relais pour dormir'],
  triste: ['Vous n’êtes pas seule', 'Parlez-en à une personne de confiance'],
  inquiete: ['L’inquiétude est fréquente', 'Notez vos questions pour votre sage-femme'],
};
/** Moral : rien n'est précoché ; Enregistrer garde la réponse ; l'aide est proposée si les réponses tristes ou inquiètes se répètent. */
const Moral: Behavior = (root, { router }) => {
  const btns = all(root, 'button[aria-pressed]');
  const on = btns.find((b) => b.getAttribute('aria-pressed') === 'true')!, off = btns.find((b) => b !== on)!;
  const css = { on: on.style.cssText, off: off.style.cssText };
  const card = cards(root).find((a) => /fatigue|seule|inquiétude|moment/i.test(txt(a)));
  const [t1, t2] = [...(card?.querySelectorAll('span span') ?? [])] as HTMLElement[];
  let sel = -1;
  const paint = () => {
    btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === sel)); b.style.cssText = i === sel ? css.on : css.off; });
    if (sel >= 0 && t1 && t2) { [t1.textContent, t2.textContent] = MOOD_CARD[MOODS[sel]]; }
  };
  paint();
  const offs = btns.map((b, i) => intercept(b, () => { sel = i; paint(); }));
  const verrou = uneFois(), save = byText(root, 'a', /^Enregistrer/)[0];
  if (save) offs.push(intercept(save, async () => {
    if (sel < 0) { showToast('Choisissez comment vous vous sentez'); return; }
    if (!verrou.libre()) return;
    setState({ moral: [...getState().moral, { date: iso(today()), mood: MOODS[sel] }] });
    if (await proposerAide(router)) return;
    showToast('Merci d’avoir pris ce moment');
    router.goBack();
  }));
  return OFF(offs);
};

/** Perte de grossesse : les choix cochés sont appliqués (aucune image de bébé, aucune célébration). */
const Perte: Behavior = (root, { router }) => {
  const [stop, hide, pause] = all(root, 'label input[type=checkbox]') as HTMLInputElement[];
  const st0 = getState();
  stop.checked = false; hide.checked = st0.masquerBebe; pause.checked = false;
  const ok = byText(root, 'a', /^Confirmer mes choix/)[0];
  return ok ? intercept(ok, async () => {
    const t = iso(today()), st = getState();
    if (stop.checked) {
      if (st.naissance && !st.lmp) {
        const q = await askChoice({ title: 'Cette perte concerne', choices: ['Une grossesse', 'Mon enfant, après sa naissance'] });
        if (q === null) return;
        if (/^Mon enfant/.test(q)) { await decesEnfant(router); return; }
      }
      const d = await askDate({ title: 'Quand est-ce arrivé ?', text: 'Cette date sert seulement à ne pas prévoir vos règles trop tôt.', max: t, min: st.lmp ?? undefined, alt: 'Je préfère ne pas préciser', ok: 'Continuer' });
      if (d === null) return;
      // un enfant est déjà suivi : c'est la personne qui décide, son carnet n'est jamais arrêté d'office
      if (st.naissance) {
        const c = await askChoice({ title: 'Le suivi de votre enfant', text: 'Vous suivez aussi un enfant dans Kiva. Que souhaitez-vous faire de son suivi ?', choices: ['Garder son suivi', 'Arrêter son suivi'] });
        if (c === null) return;
        if (/^Arrêter/.test(c)) finSuivi('autre');
      }
      const date = d === 'alt' ? t : d.value;
      endPregnancy(date, 'perte'); setState({ mode: 'cycle', perte: { date, imprecise: d === 'alt' } });
    }
    if (hide.checked) setState({ masquerBebe: true });
    if (pause.checked) { setState({ rappels: Object.fromEntries(Object.keys(getState().rappels).map((k) => [k, false])) }); void syncNotifications(); }
    showToast(stop.checked || hide.checked || pause.checked ? 'Vos choix sont enregistrés' : 'Aucun changement');
    router.push('/perte/corps', 'forward');
  }) : undefined;
};

/** « Votre corps » après une perte : le texte suit le temps écoulé. Aucune image de bébé, aucune célébration. */
const PerteCorps: Behavior = (root) => {
  const p = root.querySelector('h1')?.nextElementSibling as HTMLElement | null | undefined;
  const { perte } = getState();
  if (!p || !perte || perte.imprecise || perte.type === 'enfant') return;
  const j = gap(iso(today()), perte.date);
  if (j >= 0) p.textContent = j <= 14 ? 'Les prochains jours.' : j <= 56 ? 'Les prochaines semaines.' : 'Prenez le temps qu’il vous faut.';
};

/** Ressenti : texte privé, gardé sur le téléphone, modifiable et effaçable. */
const PerteSoutien: Behavior = (root, { router }) => {
  const ta = root.querySelector('textarea')!;
  ta.value = getState().ressenti;
  const keep = byText(root, 'a', /^Garder pour moi/)[0];
  const erase = nv('Effacer mon texte'); ta.closest('label')!.after(erase);
  const sync = () => { erase.style.display = getState().ressenti ? '' : 'none'; };
  sync();
  const offs = [subscribe(sync)];
  offs.push(intercept(erase, async () => { if (await askConfirm({ title: 'Effacer ce texte ?', text: 'Il sera supprimé de ce téléphone.', ok: 'Effacer' })) { setState({ ressenti: '' }); ta.value = ''; showToast('Texte effacé'); } }));
  if (keep) offs.push(intercept(keep, () => { setState({ ressenti: ta.value.trim() }); showToast(ta.value.trim() ? 'Vos mots sont gardés sur ce téléphone' : 'Rien à garder'); router.goBack(); }));
  return OFF(offs);
};

/** « Que ressentez-vous ? » : trois onglets de signes (grossesse, après la naissance, autre). Un signe « urgent » met l'appel en avant ; un signe « dans la journée » invite à consulter aujourd'hui. Aucun diagnostic. */
const Signes: Behavior = (root) => {
  const tabs = all(root, 'button[aria-pressed]');
  const first = root.querySelector('label') as HTMLElement;
  const tpl = first.cloneNode(true) as HTMLElement;
  const call = root.querySelector<HTMLElement>('a[href="tel:118"]')!;
  const banner = document.createElement('div');
  banner.dataset.nv = '1'; banner.setAttribute('role', 'alert');
  banner.style.cssText = 'display:none;flex-direction:column;gap:10px;background:#FFFFFF;border:2px solid #A32D1D;border-radius:20px;padding:14px;color:#A32D1D;font-weight:800;font-size:15px;line-height:1.4';
  const msg = document.createElement('span');
  const big = call.cloneNode(true) as HTMLElement;
  banner.append(msg, big);
  first.before(banner);
  const onCss = tabs[0].style.cssText, offCss = tabs[1].style.cssText, check = tabs[0].querySelector('svg')?.outerHTML ?? '';
  tabs.forEach((b) => { b.dataset.h = '1'; }); // les onglets sont gérés ici (pas par la bascule automatique)
  const ORDER: Onglet[] = ['enceinte', 'apres', 'autre'];
  const mode = getState().mode;
  // enceinte, après une naissance, ou autre situation (après une perte, on n'ouvre jamais l'onglet « enceinte »)
  let on = mode === 'grossesse' || getState().lmp ? 0 : mode === 'naissance' ? 1 : 2;
  let signes: Signe[] = [];
  let labels: HTMLElement[] = [];
  const upd = () => {
    const coches = labels.map((l, i) => ({ s: signes[i], ok: (l.querySelector('input') as HTMLInputElement).checked })).filter((x) => x.ok).map((x) => x.s);
    const urgent = coches.filter((s) => s.n === 'urgent');
    if (!coches.length) { banner.style.display = 'none'; return; }
    banner.style.display = 'flex';
    if (urgent.length) {
      const num = new Set(urgent.map((s) => s.appel ?? '118'));
      const plus = [...new Set(urgent.map((s) => s.plus).filter(Boolean))].join(' ');
      msg.textContent = `Un seul de ces signes suffit : ${num.has('118') ? 'appelez le 118 maintenant, ou allez au centre de santé ou à la maternité le plus proche.' : ''}${num.has('117') ? ' Pour votre sécurité, appelez le 117.' : ''} ${plus}`.replace(/\s+/g, ' ').trim();
      big.style.display = '';
    } else {
      msg.textContent = 'Ces signes demandent un avis : consultez un professionnel de santé aujourd’hui. Si cela s’aggrave, appelez le 118.';
      big.style.display = 'none';
    }
  };
  const show = (i: number) => {
    on = i;
    tabs.forEach((b, j) => { b.setAttribute('aria-pressed', String(j === i)); b.style.cssText = j === i ? onCss : offCss; b.querySelector('svg')?.remove(); if (j === i && check) b.insertAdjacentHTML('afterbegin', check); });
    labels.forEach((l) => l.remove());
    signes = signesDe(ORDER[i], getState().masquerBebe);
    let anchor: HTMLElement = banner;
    labels = signes.map((s) => {
      const l = tpl.cloneNode(true) as HTMLElement; l.dataset.gen = '1';
      const box = l.querySelector('input') as HTMLInputElement; box.checked = false; box.style.flexShrink = '0';
      const t = [...l.childNodes].find((n) => n.nodeType === 3) as Text | undefined; if (t) t.textContent = s.t; else l.append(s.t);
      box.addEventListener('change', upd);
      anchor.after(l); anchor = l; return l;
    });
    first.style.display = 'none';
    upd();
  };
  show(on);
  const offs = tabs.map((b, i) => intercept(b, () => show(i)));
  return () => { offs.forEach((f) => f()); labels.forEach((l) => l.remove()); banner.remove(); first.style.display = ''; };
};

export const naissance: Record<string, Behavior> = { PostAccueil, PostBebe, Moral, Perte, PerteCorps, PerteSoutien, Signes };
