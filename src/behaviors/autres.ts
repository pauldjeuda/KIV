import { getState, setState, subscribe, wipeState, type Mode } from '../data/store';
import { showToast } from '../components/toast';
import { all, byText, intercept, txt, type Behavior } from './dom';
import { goTo } from './go';

const OFF = (offs: (() => void)[]) => () => offs.forEach((f) => f());
export const lock = { mode: 'unlock' as 'unlock' | 'change' };

const MODE_LABEL: Record<Mode, string> = { cycle: 'Suivre mon cycle', grossesse: 'Suivre ma grossesse', naissance: 'Après l’accouchement' };

/** Appui long sur le logo : ouvre la page /demo. */
export const logoDemo: Behavior = (root, { router }) => {
  const logo = root.querySelector('svg[aria-label*=Kiva i], svg[role=img]') as SVGElement | null;
  const target = (logo ?? root.querySelector('svg')) as SVGElement | null;
  if (!target) return;
  let t: number | undefined;
  const start = () => { t = window.setTimeout(() => router.push('/demo', 'forward'), 700); };
  const stop = () => window.clearTimeout(t);
  target.addEventListener('pointerdown', start); target.addEventListener('pointerup', stop); target.addEventListener('pointerleave', stop); target.addEventListener('pointercancel', stop);
  target.style.touchAction = 'manipulation';
  return () => { stop(); target.removeEventListener('pointerdown', start); target.removeEventListener('pointerup', stop); target.removeEventListener('pointerleave', stop); target.removeEventListener('pointercancel', stop); };
};

const Profil: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const render = () => {
    const obj = byText(root, 'a', /^Mon objectif/)[0];
    const sub = obj?.querySelectorAll('span span')[1] as HTMLElement | undefined;
    if (sub) sub.textContent = MODE_LABEL[getState().mode];
  };
  render(); offs.push(subscribe(render));
  // accès à la page démo depuis Moi
  const last = byText(root, 'a', /^Aide et urgence/)[0];
  if (last && !root.querySelector('[data-demo]')) {
    const c = last.cloneNode(true) as HTMLElement;
    c.dataset.demo = '1'; c.removeAttribute('href');
    const spans = c.querySelectorAll('span span');
    (spans[0] as HTMLElement).textContent = 'Démo : tous les écrans';
    (spans[1] as HTMLElement).textContent = 'Parcourir chaque écran du prototype';
    c.style.cursor = 'pointer';
    last.after(c);
    offs.push(intercept(c, () => router.push('/demo', 'forward')));
  }
  return OFF(offs);
};

/** Interrupteurs : mémorisés avec le téléphone. */
function switches(root: HTMLElement, prefix: string, onChange?: (label: string, on: boolean) => void) {
  const offs: (() => void)[] = [];
  for (const lab of all(root, 'label')) {
    const input = lab.querySelector<HTMLInputElement>('input[type=checkbox]');
    if (!input) continue;
    const key = prefix + txt(lab.querySelector('span span') ?? lab).slice(0, 40);
    const saved = getState().rappels[key];
    if (saved !== undefined) input.checked = saved;
    const h = () => { setState({ rappels: { ...getState().rappels, [key]: input.checked } }); onChange?.(txt(lab), input.checked); };
    input.addEventListener('change', h); offs.push(() => input.removeEventListener('change', h));
  }
  return offs;
}

const Rappels: Behavior = (root, { router }) => {
  const offs = switches(root, 'rappel:');
  const save = byText(root, 'a', /^Enregistrer/)[0];
  if (save) offs.push(intercept(save, () => { showToast('Rappels enregistrés'); router.goBack(); }));
  return OFF(offs);
};

const Reglages: Behavior = (root, { router }) => {
  const offs = switches(root, 'reglage:', (label, on) => { if (/^Code de verrouillage/.test(label)) setState({ code: on }); });
  const code = byText(root, 'label', /^Code de verrouillage/)[0]?.querySelector('input');
  if (code) code.checked = getState().code;
  const change = byText(root, 'a', /^Changer le code/)[0];
  if (change) offs.push(intercept(change, () => { lock.mode = 'change'; router.push('/code', 'forward'); }));
  const exp = byText(root, 'a', /^Exporter mes données/)[0];
  if (exp) offs.push(intercept(exp, () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kiva-donnees.json'; a.click();
    showToast('Fichier prêt');
  }));
  return OFF(offs);
};

const Supprimer: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const keep = byText(root, 'a', /^Garder mon compte/)[0];
  if (keep) offs.push(intercept(keep, () => router.goBack()));
  const del = byText(root, 'a', /^Supprimer définitivement/)[0];
  if (del) offs.push(intercept(del, () => { void wipeState().then(() => { router.push('/splash', 'root', 'replace'); window.setTimeout(() => showToast('Toutes vos données ont été effacées'), 400); }); }));
  return OFF(offs);
};

const MiseAJour: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const ok = byText(root, 'a', /^Mettre à jour/)[0];
  if (ok) offs.push(intercept(ok, () => { showToast('Kiva est à jour'); router.goBack(); }));
  const later = byText(root, 'a', /^Plus tard/)[0];
  if (later) offs.push(intercept(later, () => router.goBack()));
  return OFF(offs);
};

/** Verrouillage simulé : code 1234. En mode « changer », tout code à 4 chiffres devient le nouveau code. */
const Code: Behavior = (root, { router }) => {
  const keys = all(root, 'button');
  const dots = all(root, 'span[aria-hidden], div[aria-hidden]').filter((d) => d.style.borderRadius && d.style.width === d.style.height && parseInt(d.style.width) <= 20);
  let v = '';
  const paint = () => dots.forEach((d, i) => { d.style.background = i < v.length ? '#121F49' : '#FFFFFF'; });
  const offs: (() => void)[] = [];
  paint();
  const press = (k: string) => {
    if (k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += k;
    paint();
    if (v.length === 4) {
      window.setTimeout(() => {
        if (lock.mode === 'change') { lock.mode = 'unlock'; setState({ code: true }); showToast('Code mis à jour'); router.goBack(); return; }
        if (v === '1234') goTo(router, '/tabs/accueil'); else { showToast('Code incorrect. Essayez 1234.'); v = ''; paint(); }
      }, 150);
    }
  };
  keys.forEach((b) => offs.push(intercept(b, () => press(txt(b)))));
  const forgot = byText(root, 'a', /Code oublié/)[0];
  if (forgot) offs.push(intercept(forgot, () => showToast('Pour cet essai, le code est 1234')));
  return OFF(offs);
};

const Objectif2: Behavior = (root, ctx) => {
  // depuis Moi, « Continuer » enregistre le choix et revient au profil
  const go = byText(root, 'a', /^Continuer/)[0];
  if (!go || !getState().onboarded) return;
  const off = intercept(go, () => {
    const sel = all(root, 'button[aria-pressed=true]')[0];
    const label = sel ? txt(sel) : '';
    const mode: Mode = /grossesse/.test(label) ? 'grossesse' : /accouchement/.test(label) ? 'naissance' : 'cycle';
    setState({ mode, objectif: label });
    showToast('Objectif mis à jour'); ctx.router.goBack();
  });
  return off;
};

const Proche: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const send = byText(root, 'a', /^Envoyer par SMS/)[0];
  const ta = root.querySelector('textarea');
  if (send) offs.push(intercept(send, () => { window.location.href = `sms:?body=${encodeURIComponent(ta?.value ?? '')}`; }));
  for (const a of byText(root, 'a', /^(Maman|Ajouter un contact)/)) offs.push(intercept(a, () => showToast('Bientôt disponible')));
  void router;
  return OFF(offs);
};

const Semaines: Behavior = (root, { router }) => {
  const offs = all(root, 'a').filter((a) => /^\d+$/.test(txt(a))).map((a) => intercept(a, () => {
    setState({ semaine: +txt(a), mode: 'grossesse' }); router.push('/tabs/accueil', 'root', 'replace');
  }));
  return OFF(offs);
};

const Perte: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const ok = byText(root, 'a', /^Confirmer mes choix/)[0];
  if (ok) offs.push(intercept(ok, () => { setState({ mode: 'cycle' }); showToast('Vos choix sont enregistrés'); router.push('/perte/corps', 'forward'); }));
  return OFF(offs);
};

const PerteSoutien: Behavior = (root, { router }) => {
  const keep = byText(root, 'a', /^Garder pour moi/)[0];
  return keep ? intercept(keep, () => { showToast('Vos mots restent sur ce téléphone'); router.goBack(); }) : undefined;
};

const Explorer: Behavior = (root) => {
  const input = root.querySelector<HTMLInputElement>('input[type=search], input');
  const items = all(root, 'a').filter((a) => !a.getAttribute('aria-label') && txt(a).length > 2 && /Article|Nutrition/.test(a.getAttribute('href') ?? '') );
  if (!input) return;
  const h = () => { const q = input.value.trim().toLowerCase(); items.forEach((a) => { a.style.display = !q || txt(a).toLowerCase().includes(q) ? '' : 'none'; }); };
  input.addEventListener('input', h);
  return () => input.removeEventListener('input', h);
};

const Retry: Behavior = (root, { router }) => {
  const a = byText(root, 'a', /Réessayer/)[0];
  return a ? intercept(a, () => { showToast('Connexion rétablie'); router.goBack(); }) : undefined;
};

const Vide: Behavior = (root, { router }) => {
  const a = byText(root, 'a', /^Je ne m.en souviens pas/)[0];
  if (!a) return;
  return intercept(a, () => { setState({ calendrierOuvert: true }); router.push('/tabs/calendrier', 'root', 'replace'); });
};

export const autres: Record<string, Behavior> = {
  Vide, Profil, Rappels, Reglages, Supprimer, MiseAJour, Code, Objectif2, Proche, Semaines, Perte, PerteSoutien, Explorer, HorsLigne: Retry, Erreur: Retry };
