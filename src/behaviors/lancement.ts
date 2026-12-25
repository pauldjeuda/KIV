import { askNotificationPermission, syncNotifications } from '../data/notifs';
import { KEYS } from '../domain/reminders';
import { setState, getState, type Mode } from '../data/store';
import { showToast } from '../components/toast';
import { all, byText, choice, intercept, type Behavior } from './dom';
import { goTo } from './go';
import { withWait } from '../components/wait';
import { demanderCode } from '../data/codeMail';
import { deconnecter, connecterEmail, connecterGoogle, creerCompteEmail, envoyerReinitialisation, type Compte, type Resultat } from '../data/auth';
import { prenomDepuisNom, verifierConnexion, verifierInscription, emailValide } from '../domain/auth';

/** Compte réussi : on garde seulement l'e-mail et le nom ; le prénom vient du compte s'il n'est pas déjà choisi. */
function compteConnecte(router: Parameters<typeof goTo>[0], c: Compte) {
  const st = getState();
  setState({ compte: c, prenom: st.prenom || prenomDepuisNom(c.nom) });
  showToast('Connectée');
  goTo(router, '/tabs/accueil');
}
/** Appel réseau avec garde contre le double appui ; le message d'erreur est montré tel quel. */
function enCours<T>(a: HTMLElement, f: () => Promise<Resultat<T>>, ok: (v: T) => void) {
  if (a.dataset.busy) return;
  (document.activeElement as HTMLElement | null)?.blur?.(); // range le clavier : il cache le bouton et les messages sur iPhone
  a.dataset.busy = '1'; a.style.opacity = '.6'; showToast('Un instant…');
  void f().then((r) => {
    if (r.ok) ok(r.valeur); else if (!r.annule) showToast(r.message);
  }).finally(() => { delete a.dataset.busy; a.style.opacity = ''; });
}

/** Touche Entrée du clavier : champ suivant, puis le bouton principal (sur iPhone, le clavier recouvre ce bouton). */
function entree(champs: HTMLInputElement[], go?: HTMLElement) {
  const offs = champs.map((c, i) => {
    const suivant = champs[i + 1]; c.enterKeyHint = suivant ? 'next' : 'go';
    const h = (e: KeyboardEvent) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if (suivant) suivant.focus(); else go?.click(); };
    c.addEventListener('keydown', h); return () => c.removeEventListener('keydown', h);
  });
  return () => offs.forEach((f) => f());
}

const MODES: Mode[] = ['cycle', 'conception', 'grossesse', 'naissance', 'cycle'];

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
  offs.push(entree([input], go));
  if (go) offs.push(intercept(go, () => {
    if (!emailValide(input.value)) { showToast('Entrez votre adresse e-mail (exemple : prenom@exemple.com)'); input.focus(); return; }
    // le code part par e-mail ; on passe à l'écran suivant seulement s'il est bien parti
    enCours(go, () => demanderCode(input.value), () => { showToast('Code envoyé : regardez vos e-mails'); router.push('/code-sms', 'forward'); });
  }));
  // « Continuer sans compte » : on se déconnecte vraiment (sinon l'ancien compte réapparaît dans l'application)
  for (const a of byText(root, 'a', /^Continuer sans compte/)) offs.push(intercept(a, () => {
    const st = getState();
    if (st.compte) {
      void deconnecter().catch(() => undefined);
      // le prénom repris de l'ancien compte part avec lui ; un prénom choisi à la main reste
      setState({ compte: null, sauvegarde: false, sauvegardeLe: null, prenom: st.prenom === prenomDepuisNom(st.compte.nom) ? '' : st.prenom });
    }
    goTo(router, '/tabs/accueil');
  }));
  // Google : vraie connexion Android. Sans réseau ou sans configuration, un message le dit et l'application reste utilisable.
  for (const a of byText(root, 'a', /Google$/)) offs.push(intercept(a, () => enCours(a, connecterGoogle, (c) => compteConnecte(router, c))));
  for (const a of byText(root, 'a', /^Mot de passe$/)) offs.push(intercept(a, () => router.push('/connexion', 'forward')));
  return () => offs.forEach((f) => f());
};

const Connexion: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const [email, mdp] = [...root.querySelectorAll('input')];
  const go = byText(root, 'a', /^Se connecter/)[0];
  offs.push(entree([email, mdp], go));
  if (go) offs.push(intercept(go, () => {
    const err = verifierConnexion(email.value, mdp.value);
    if (err) { showToast(err); return; }
    enCours(go, () => connecterEmail(email.value, mdp.value), (c) => compteConnecte(router, c));
  }));
  return () => offs.forEach((f) => f());
};

/** [NOUVEAU] Création d'un compte par e-mail. */
const CreerCompte: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const [email, mdp, conf] = [...root.querySelectorAll('input')];
  const go = byText(root, 'a', /^Créer mon compte/)[0];
  offs.push(entree([email, mdp, conf], go));
  if (go) offs.push(intercept(go, () => {
    const err = verifierInscription(email.value, mdp.value, conf.value);
    if (err) { showToast(err); return; }
    enCours(go, () => creerCompteEmail(email.value, mdp.value), (c) => compteConnecte(router, c));
  }));
  return () => offs.forEach((f) => f());
};

/** Récupération : e-mail uniquement ; le message arrive par Firebase. Même réponse que l'adresse existe ou non. */
const Recuperation: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const email = root.querySelector('input')!;
  const go = byText(root, 'a', /^Recevoir le message/)[0];
  offs.push(entree([email], go));
  if (go) offs.push(intercept(go, () => {
    if (!emailValide(email.value)) { showToast('Entrez une adresse e-mail valide'); return; }
    enCours(go, () => envoyerReinitialisation(email.value), () => { showToast('Si un compte existe, un message vient d’être envoyé'); router.goBack(); });
  }));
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

export const lancement: Record<string, Behavior> = { Objectif, Compte, Connexion, CreerCompte, Recuperation, PermNotif };
