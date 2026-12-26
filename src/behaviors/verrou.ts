import { getState, setState } from '../data/store';
import { getQuestion, hasPin, removePin, setPin, setQuestion, tryAnswer, tryPin, waitLeft } from '../data/lock';
import { askConfirm, askText } from '../components/prompt';
import { wipeState } from '../data/store';
import { formatWait } from '../domain/pin';
import { showToast } from '../components/toast';
import { all, byText, intercept, txt, type Behavior } from './dom';
import { goTo } from './go';
import { demanderEmpreinte } from '../data/biometrie';

/** `retour` : écran à rouvrir après le code (la saisie du code reçu par e-mail, sinon perdu). */
export const lock = { mode: 'unlock' as 'unlock' | 'set' | 'change' | 'disable', retour: null as string | null };
function ouvrir(router: Parameters<typeof goTo>[0]) { const p = lock.retour; lock.retour = null; if (p) router.push(p, 'root', 'replace'); else goTo(router, '/tabs/accueil'); }

type Step = 'verify' | 'new' | 'confirm';
const TITLES: Record<Step, string> = { verify: 'Entrez votre code', new: 'Choisissez un code à 4 chiffres', confirm: 'Confirmez votre code' };

/** Après le choix du code : la question secrète (facultative, mais sans elle un code oublié oblige à tout effacer). */
async function chooseQuestion() {
  const q = await askText({ title: 'Question secrète', text: 'Elle servira si vous oubliez votre code. Choisissez une réponse que vous seule connaissez.', placeholder: 'Par exemple : nom de ma première école', ok: 'Continuer' });
  if (!q) { showToast('Sans question secrète, un code oublié oblige à effacer vos données'); return; }
  const a = await askText({ title: 'Votre réponse', text: q, placeholder: 'Votre réponse', ok: 'Enregistrer' });
  if (!a || a.length < 3) { showToast('Réponse trop courte : aucune question enregistrée'); return; }
  await setQuestion(q.slice(0, 120), a);
}

/** Écran du code : ouverture, choix, changement ou retrait. Le code est vérifié par empreinte PBKDF2, avec attente après 5 erreurs. */
export const Code: Behavior = (root, { router }) => {
  let mode: 'unlock' | 'set' | 'change' | 'disable' | 'reset' = lock.mode;
  let steps: Step[] = mode === 'unlock' || mode === 'disable' ? ['verify'] : mode === 'set' ? ['new', 'confirm'] : ['verify', 'new', 'confirm'];
  let at = 0, v = '', first = '', busy = false;
  const keys = all(root, 'button');
  const rang = root.querySelector<HTMLElement>('[role=img][aria-label*="saisi"],[role=img][data-rang]');
  rang?.setAttribute('data-rang', '1'); // l'étiquette change ensuite (et peut être traduite)
  const dots = rang ? ([...rang.children] as HTMLElement[]) : [];
  const title = byText(root, 'h1,h2,p,div,span', /^Entrez votre code$/)[0];
  const forgot = byText(root, 'a', /Code oublié/)[0];
  const paint = () => { dots.forEach((d, i) => { d.style.background = i < v.length ? '#121F49' : '#FFFFFF'; }); rang?.setAttribute('aria-label', `${v.length} chiffres saisis sur 4`); };
  const head = () => { if (title) title.textContent = TITLES[steps[at]]; };
  // choix, changement ou retrait : le même lien permet de renoncer
  const renoncer = forgot && mode !== 'unlock' ? forgot : null;
  if (renoncer) renoncer.textContent = 'Annuler';
  head(); paint();
  const offs: (() => void)[] = [];
  if (renoncer) offs.push(intercept(renoncer, () => router.goBack()));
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
      if (mode === 'unlock') { ouvrir(router); return; }
      if (mode === 'disable') { await removePin(); setState({ code: false, empreinte: false }); showToast('Code retiré'); router.goBack(); return; }
      at++; reset(); head(); return;
    }
    if (step === 'new') { first = v; at++; reset(); head(); return; }
    if (v !== first) { showToast('Les deux codes ne sont pas les mêmes'); at = steps.indexOf('new'); first = ''; reset(); head(); return; }
    await setPin(v); setState({ code: true });
    if (mode === 'reset') { showToast('Nouveau code enregistré'); ouvrir(router); return; }
    await chooseQuestion();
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
  // « Code oublié ? » : la question secrète permet de choisir un nouveau code ; sans question, il faut tout effacer
  if (forgot && mode === 'unlock') offs.push(intercept(forgot, async () => {
    const q = await getQuestion();
    if (!q) {
      const ok = await askConfirm({ title: 'Code oublié', text: 'Aucune question secrète n’a été choisie. Pour entrer de nouveau, il faut effacer toutes vos données de ce téléphone. Voulez-vous le faire ?', ok: 'Tout effacer' });
      if (ok) { try { await wipeState(); } catch { showToast('L’effacement n’a pas pu se faire. Réessayez.'); return; } router.push('/splash', 'root', 'replace'); }
      return;
    }
    const a = await askText({ title: q, text: 'Répondez à votre question secrète.', ok: 'Valider' });
    if (!a) return;
    const r = await tryAnswer(a);
    if (!r.ok) { showToast(r.wait > 0 ? `Trop d’essais. Réessayez dans ${formatWait(r.wait)}.` : 'Ce n’est pas la bonne réponse'); return; }
    mode = 'reset'; steps = ['new', 'confirm']; at = 0; first = ''; reset(); head(); forgot.style.display = 'none';
  }));
  // [NOUVEAU] empreinte : proposée à l'ouverture ; le code reste toujours possible
  if (mode === 'unlock' && getState().empreinte && forgot?.parentElement) {
    const essayer = async () => { if (await demanderEmpreinte('Ouvrir Kiva')) ouvrir(router); };
    const lien = document.createElement('a');
    lien.href = '#'; lien.textContent = 'Utiliser mon empreinte'; lien.setAttribute('data-nv', '1');
    lien.style.cssText = forgot.style.cssText; lien.className = forgot.className;
    forgot.parentElement.insertBefore(lien, forgot);
    offs.push(intercept(lien, () => { void essayer(); }));
    offs.push(() => lien.remove());
    void essayer();
  }
  // sans code enregistré, l'écran d'ouverture ne bloque pas
  if (mode === 'unlock') void hasPin().then((h) => { if (!h && !getState().code) goTo(router, '/tabs/accueil'); });
  return () => offs.forEach((f) => f());
};
