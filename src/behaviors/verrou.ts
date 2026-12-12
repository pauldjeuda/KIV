import { getState, setState } from '../data/store';
import { hasPin, removePin, setPin, tryPin, waitLeft } from '../data/lock';
import { formatWait } from '../domain/pin';
import { showToast } from '../components/toast';
import { all, byText, intercept, txt, type Behavior } from './dom';
import { goTo } from './go';

export const lock = { mode: 'unlock' as 'unlock' | 'set' | 'change' | 'disable' };

type Step = 'verify' | 'new' | 'confirm';
const TITLES: Record<Step, string> = { verify: 'Entrez votre code', new: 'Choisissez un code à 4 chiffres', confirm: 'Confirmez votre code' };

/** Écran du code : ouverture, choix, changement ou retrait. Le code est vérifié par empreinte PBKDF2, avec attente après 5 erreurs. */
export const Code: Behavior = (root, { router }) => {
  const mode = lock.mode;
  const steps: Step[] = mode === 'unlock' || mode === 'disable' ? ['verify'] : mode === 'set' ? ['new', 'confirm'] : ['verify', 'new', 'confirm'];
  let at = 0, v = '', first = '', busy = false;
  const keys = all(root, 'button');
  const dots = all(root, 'span[aria-hidden], div[aria-hidden]').filter((d) => d.style.borderRadius && d.style.width === d.style.height && parseInt(d.style.width) <= 20);
  const title = byText(root, 'h1,h2,p,div,span', /^Entrez votre code$/)[0];
  const forgot = byText(root, 'a', /Code oublié/)[0];
  const paint = () => dots.forEach((d, i) => { d.style.background = i < v.length ? '#121F49' : '#FFFFFF'; });
  const head = () => { if (title) title.textContent = TITLES[steps[at]]; };
  if (forgot && mode !== 'unlock') forgot.style.display = 'none';
  head(); paint();
  const offs: (() => void)[] = [];
  const reset = () => { v = ''; paint(); };
  const done = async () => {
    const step = steps[at];
    if (step === 'verify') {
      const r = await tryPin(v);
      if (!r.ok) {
        if (r.wait > 0) showToast(`Trop d’essais. Réessayez dans ${formatWait(r.wait)}.`);
        else showToast(r.triesBeforeWait > 0 ? `Code incorrect (${r.triesBeforeWait} essai${r.triesBeforeWait > 1 ? 's' : ''} avant une attente)` : 'Code incorrect');
        reset(); return;
      }
      if (mode === 'unlock') { goTo(router, '/tabs/accueil'); return; }
      if (mode === 'disable') { await removePin(); setState({ code: false }); showToast('Code retiré'); router.goBack(); return; }
      at++; reset(); head(); return;
    }
    if (step === 'new') { first = v; at++; reset(); head(); return; }
    if (v !== first) { showToast('Les deux codes ne sont pas les mêmes'); at = steps.indexOf('new'); first = ''; reset(); head(); return; }
    await setPin(v); setState({ code: true });
    showToast(mode === 'change' ? 'Code mis à jour' : 'Code activé'); router.goBack();
  };
  const press = async (k: string) => {
    if (busy) return;
    if (k === '⌫') v = v.slice(0, -1);
    else if (/^\d$/.test(k) && v.length < 4) v += k;
    paint();
    if (v.length === 4) {
      busy = true;
      const w = steps[at] === 'verify' ? await waitLeft() : 0;
      if (w > 0) { showToast(`Trop d’essais. Réessayez dans ${formatWait(w)}.`); reset(); } else await done();
      busy = false;
    }
  };
  keys.forEach((b) => offs.push(intercept(b, () => { void press(txt(b)); })));
  // « Code oublié ? » attend votre décision (BACKEND.md, section E) : aucune récupération n'existe pour l'instant
  if (forgot && mode === 'unlock') offs.push(intercept(forgot, () => showToast('La récupération du code n’est pas encore disponible')));
  // sans code enregistré, l'écran d'ouverture ne bloque pas
  if (mode === 'unlock') void hasPin().then((h) => { if (!h && !getState().code) goTo(router, '/tabs/accueil'); });
  return () => offs.forEach((f) => f());
};
