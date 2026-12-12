import { askNotificationPermission, syncNotifications } from '../data/notifs';
import { KEYS } from '../domain/reminders';
import { setState, getState, type Mode } from '../data/store';
import { showToast } from '../components/toast';
import { all, byText, choice, intercept, type Behavior } from './dom';
import { goTo } from './go';
import { withWait } from '../components/wait';

const MODES: Mode[] = ['cycle', 'cycle', 'grossesse', 'naissance', 'cycle'];

const Objectif: Behavior = (root, { router }) => {
  const btns = all(root, 'button[aria-pressed]');
  let sel = Math.max(0, MODES.indexOf(getState().mode));
  const offs = [choice(btns, sel, (i) => { sel = i; })];
  const go = byText(root, 'a', /^Continuer/)[0];
  if (go) offs.push(intercept(go, () => { setState({ mode: MODES[sel], ouvrirPerte: sel === 4 }); router.push('/compte', 'forward'); }));
  return () => offs.forEach((f) => f());
};

const Compte: Behavior = (root, { router }) => {
  const input = root.querySelector('input')!;
  const offs: (() => void)[] = [];
  const go = byText(root, 'a', /^Recevoir le code/)[0];
  if (go) offs.push(intercept(go, () => {
    if (input.value.replace(/\D/g, '').length < 8) { showToast('Entrez votre numéro (exemple : 6 12 34 56 78)'); input.focus(); return; }
    withWait(900, () => router.push('/code-sms', 'forward'));
  }));
  for (const a of byText(root, 'a', /^(Continuer sans compte|Google)/)) offs.push(intercept(a, () => goTo(router, '/tabs/accueil')));
  return () => offs.forEach((f) => f());
};

const Connexion: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const go = byText(root, 'a', /^Se connecter/)[0];
  if (go) offs.push(intercept(go, () => withWait(900, () => goTo(router, '/tabs/accueil'))));
  return () => offs.forEach((f) => f());
};

const PermNotif: Behavior = (root, { router }) => {
  const offs = all(root, 'a').map((a) => intercept(a, async () => {
    if (/^Oui/.test(a.textContent ?? '')) {
      // vraie demande de permission Android ; le rappel des règles n'est choisi que si elle est accordée
      if (await askNotificationPermission()) { setState({ rappels: { ...getState().rappels, [KEYS.regles]: true } }); void syncNotifications(); }
    }
    goTo(router, '/tabs/accueil');
  }));
  return () => offs.forEach((f) => f());
};

export const lancement: Record<string, Behavior> = { Objectif, Compte, Connexion, PermNotif };
