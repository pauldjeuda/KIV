import { getState, setState, subscribe, wipeState, type Mode } from '../data/store';
import { showToast } from '../components/toast';
import { all, byText, intercept, txt, type Behavior } from './dom';
import { goTo } from './go';
import { lock, Code } from './verrou';
import { askNotificationPermission, syncNotifications } from '../data/notifs';
import { flagsOf, KEYS } from '../domain/reminders';
import { exportData } from '../data/exporter';
import { askConfirm } from '../components/prompt';

const OFF = (offs: (() => void)[]) => () => offs.forEach((f) => f());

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
function switches(root: HTMLElement, prefix: string, onChange?: (label: string, on: boolean) => void, offByDefault = false) {
  const offs: (() => void)[] = [];
  for (const lab of all(root, 'label')) {
    const input = lab.querySelector<HTMLInputElement>('input[type=checkbox]');
    if (!input) continue;
    const key = prefix + txt(lab.querySelector('span span') ?? lab).slice(0, 40);
    const saved = getState().rappels[key];
    if (saved !== undefined) input.checked = saved; else if (offByDefault) input.checked = false;
    const h = () => { const on = input.checked; setState({ rappels: { ...getState().rappels, [key]: on } }); onChange?.(txt(lab), on); };
    input.addEventListener('change', h); offs.push(() => input.removeEventListener('change', h));
  }
  return offs;
}

const Rappels: Behavior = (root, { router }) => {
  // rien n'est programmé tant que vous n'avez pas choisi : les interrupteurs démarrent éteints
  const offs = switches(root, 'rappel:', (label, on) => {
    if (on && /^Rendez-vous médicaux/.test(label)) showToast('Pas encore programmé : aucune date de rendez-vous n’est notée dans Kiva');
  }, true);
  const save = byText(root, 'a', /^Enregistrer/)[0];
  if (save) offs.push(intercept(save, async () => {
    const f = flagsOf(getState().rappels);
    if (f.regles || f.humeur || f.eau) {
      const ok = await askNotificationPermission();
      if (!ok) { showToast('Autorisez les notifications dans les réglages du téléphone'); return; }
    }
    await syncNotifications();
    showToast('Rappels enregistrés'); router.goBack();
  }));
  return OFF(offs);
};

const Reglages: Behavior = (root, { router }) => {
  const offs = switches(root, 'reglage:', (label, on) => {
    if (!/^Code de verrouillage/.test(label)) return;
    // le code n'est actif qu'une fois choisi : on repasse l'interrupteur à son état réel, puis on ouvre l'écran du code
    const cb = byText(root, 'label', /^Code de verrouillage/)[0]?.querySelector('input');
    if (cb) cb.checked = getState().code;
    lock.mode = on ? 'set' : 'disable';
    router.push('/code', 'forward');
  });
  const code = byText(root, 'label', /^Code de verrouillage/)[0]?.querySelector('input');
  const sync = () => { if (code) code.checked = getState().code; };
  sync(); offs.push(subscribe(sync));
  const change = byText(root, 'a', /^Changer le code/)[0];
  if (change) offs.push(intercept(change, () => {
    if (!getState().code) { showToast('Activez d’abord le code de verrouillage'); return; }
    lock.mode = 'change'; router.push('/code', 'forward');
  }));
  const exp = byText(root, 'a', /^Exporter mes données/)[0];
  if (exp) offs.push(intercept(exp, async () => {
    const ok = await askConfirm({ title: 'Exporter vos données ?', text: 'Le fichier n’est pas chiffré : toute personne qui l’ouvre peut lire vos données de santé. Gardez-le en lieu sûr.', ok: 'Exporter' });
    if (!ok) return;
    try { await exportData(); showToast('Fichier prêt'); } catch { showToast('L’export n’a pas pu se faire'); }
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
