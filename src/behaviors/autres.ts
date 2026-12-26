import { getState, setState, subscribe, wipeState, type Mode } from '../data/store';
import { showToast } from '../components/toast';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Share } from '@capacitor/share';
import { getAnalysis, getPregnancy } from '../data/store';
import { effacerPannes, texteSignalement } from '../data/erreurs';
import { readExport } from '../domain/backup';
import { jourMois } from '../domain/resume';
import { tr } from '../i18n/tr';
import { all, byText, carte, choice, intercept, txt, type Behavior } from './dom';
import { LANG } from '../i18n/lang';
import { origine } from '../i18n/Traducteur';
import { goTo } from './go';
import { lock, Code } from './verrou';
import { askNotificationPermission, syncNotifications } from '../data/notifs';
import { KEYS } from '../domain/reminders';
import { demanderCode, masquer, verifierCode } from '../data/codeMail';
import { normalizePhone } from '../domain/sms';
import { exportData } from '../data/exporter';
import { askConfirm, askText } from '../components/prompt';
import { demanderEmpreinte, empreinteDisponible } from '../data/biometrie';
import { changerIcone } from '../data/icone';
import { surIphone } from '../data/plateforme';
import { enLigne } from '../data/reseau';
import { ouvrirLien } from '../data/miseajour';
import { autorise, installationPossible, ouvrirReglagesInstallation, telechargerEtInstaller } from '../data/installation';
import { enMo } from '../domain/update';
import { etat } from '../data/etat';
import { iso, today } from '../data/dates';
import { deconnecter, supprimerCompteEnLigne } from '../data/auth';
import { lire, sauvegarder, supprimerCopie } from '../data/sauvegarde';
import { askChoice } from '../components/prompt';
import { restoreData } from '../data/store';
import { nomMethode, hormonale } from '../domain/contraception';
import { choisirContraception, choisirEtape, fermerGrossesse, nomEtape } from './situations';
import { motDePasseValide } from '../domain/cryptoBackup';

const OFF = (offs: (() => void)[]) => () => offs.forEach((f) => f());

const MODE_LABEL: Record<Mode, string> = { cycle: 'Suivre mon cycle', conception: 'Avoir un bébé', grossesse: 'Suivre ma grossesse', naissance: 'Après l’accouchement' };

const prenomOuEmail = (e: string) => e.split('@')[0] || 'Mon compte';

const Profil: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  // [NOUVEAU] compte connecté : photo, nom, e-mail (la déconnexion est la ligne « Se déconnecter » plus bas)
  const card = document.createElement('div'); card.dataset.nv = '1';
  card.style.cssText = 'display:flex;align-items:center;gap:12px;min-height:66px;flex-shrink:0;padding:6px 14px 6px 8px;border-radius:30px;background:#FFFFFF';
  const avatar = document.createElement('span');
  avatar.style.cssText = 'width:52px;height:52px;border-radius:26px;background:#CDD9CE;display:flex;align-items:center;justify-content:center;font:800 22px "Baloo 2",sans-serif;color:#365766;overflow:hidden;flex-shrink:0';
  const infos = document.createElement('span'); infos.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column';
  const l1 = document.createElement('span'); l1.style.cssText = 'font-weight:800;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  const l2 = document.createElement('span'); l2.style.cssText = 'font-size:12px;color:#365766;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  const l3 = document.createElement('span'); l3.style.cssText = 'font-size:11px;font-weight:700;color:#365766';
  infos.append(l1, l2, l3); card.append(avatar, infos);
  root.querySelector('h1')?.parentElement?.parentElement?.nextElementSibling?.children[0]?.after(card);
  offs.push(() => card.remove());
  const render = () => {
    const c = getState().compte;
    card.style.display = c ? 'flex' : 'none';
    if (c) {
      l1.textContent = c.nom || prenomOuEmail(c.email); l2.textContent = c.email; l3.textContent = c.google ? 'Connectée avec Google' : 'Connectée par e-mail';
      const ini = (c.nom || c.email || '?').trim().charAt(0).toUpperCase();
      if (c.photo) {
        const img = document.createElement('img'); img.src = c.photo; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.style.cssText = 'width:100%;height:100%;object-fit:cover';
        img.onerror = () => { avatar.textContent = ini; };
        avatar.replaceChildren(img);
      } else avatar.textContent = ini;
    }
    const obj = byText(root, 'a', /^Mon objectif/)[0];
    const sub = obj?.querySelectorAll('span span')[1] as HTMLElement | undefined;
    if (sub) sub.textContent = MODE_LABEL[getState().mode];
    const st = getState();
    const row = (re: RegExp) => byText(root, 'a', re)[0]?.querySelectorAll('span span')[1] as HTMLElement | undefined;
    const proches = row(/^Mes proches/); if (proches) proches.textContent = st.contacts.length ? `${st.contacts.length} personne${st.contacts.length > 1 ? 's' : ''} de confiance` : 'Aucun proche ajouté';
    const n = Object.values(KEYS).filter((k) => st.rappels[k]).length;
    const rap = row(/^Mes rappels/); if (rap) rap.textContent = n ? `${n} rappel${n > 1 ? 's' : ''} actif${n > 1 ? 's' : ''}` : 'Aucun rappel actif';
    const h1 = root.querySelector('h1'); if (h1) h1.textContent = st.prenom ? `Bonjour, ${st.prenom}` : 'Bonjour';
  };
  render(); offs.push(subscribe(render));
  // [NOUVEAU] « Ma contraception » et « Mon étape de vie » : elles changent les prévisions
  const ligne = byText(root, 'a', /^Mon objectif/)[0];
  if (ligne) {
    const ajouter = (apres: HTMLElement, titre: string, bg: string, dessin: string, sous: () => string, fn: () => void) => {
      const c = ligne.cloneNode(true) as HTMLElement; c.dataset.nv = '1'; c.removeAttribute('href'); c.style.cursor = 'pointer'; c.style.background = bg;
      const [a, b] = c.querySelectorAll('span span') as unknown as HTMLElement[]; a.textContent = titre;
      const svg = c.querySelector('svg'); if (svg) svg.innerHTML = `<path d="${dessin}" fill="none" stroke="#121F49" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>`;
      const maj = () => { b.textContent = sous(); }; maj(); offs.push(subscribe(maj));
      apres.after(c); offs.push(() => c.remove()); offs.push(intercept(c, fn)); return c;
    };
    const contra = ajouter(ligne, 'Ma contraception', '#CDD9CE', 'M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z', () => { const c = getState().contraception; return c ? nomMethode(c.methode) : 'Non précisée'; }, () => { void choisirContraception(); });
    ajouter(contra, 'Mon étape de vie', '#FFEBC7', 'M12 21V10M12 10c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.500-5-6-5 0 3 2.500 5 6 5z', () => nomEtape(getState().etape), () => { void choisirEtape(); });
  }
  // [NOUVEAU] partager un résumé choisi avec un proche, et signaler un problème
  const aide = byText(root, 'a', /^Aide et urgence/)[0];
  if (aide) {
    const plus = (apres: HTMLElement, titre: string, sous: string, fn: () => void) => { const c = aide.cloneNode(true) as HTMLElement; c.dataset.nv = '1'; c.removeAttribute('href'); c.style.cursor = 'pointer'; const [a, b] = c.querySelectorAll('span span') as unknown as HTMLElement[]; a.textContent = titre; b.textContent = sous; apres.after(c); offs.push(() => c.remove(), intercept(c, fn)); return c; };
    const sig = plus(aide, 'Signaler un problème', 'Vous relisez le message avant de l’envoyer', () => { void signaler(); });
    aide.before(sig);
    const par = plus(aide, 'Partager un résumé', 'Vous choisissez quoi et à qui', () => { void partagerResume(); }); aide.before(par);
  }
  // [NOUVEAU] « Se déconnecter » (visible seulement avec un compte connecté), sous « Aide et urgence »
  const last = byText(root, 'a', /^Aide et urgence/)[0];
  if (last && !root.querySelector('[data-sortie]')) {
    const c = last.cloneNode(true) as HTMLElement;
    c.dataset.sortie = '1'; c.removeAttribute('href'); c.style.cursor = 'pointer';
    const spans = c.querySelectorAll('span span');
    (spans[0] as HTMLElement).textContent = 'Se déconnecter';
    (spans[1] as HTMLElement).textContent = 'Vos données restent sur ce téléphone';
    const icone = c.querySelectorAll('svg')[0];
    if (icone) icone.innerHTML = '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" fill="none" stroke="#121F49" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>';
    last.after(c);
    // connecté : « Se déconnecter » ; pas connecté : « Se connecter » (la ligne est toujours là, jamais cachée)
    const montrer = () => {
      const on = !!getState().compte;
      (spans[0] as HTMLElement).textContent = on ? 'Se déconnecter' : 'Se connecter';
      (spans[1] as HTMLElement).textContent = on ? 'Vos données restent sur ce téléphone' : 'Créer un compte ou retrouver le vôtre';
    };
    montrer(); offs.push(subscribe(montrer)); offs.push(() => c.remove());
    let occupe = false;
    offs.push(intercept(c, async () => {
      if (occupe) return;
      if (!getState().compte) { router.push('/compte', 'forward'); return; }
      occupe = true;
      try {
        const ok = await askConfirm({ title: 'Vous déconnecter ?', text: 'Vos données restent sur ce téléphone. Vous pourrez vous reconnecter plus tard.', ok: 'Me déconnecter' });
        if (!ok) return;
        // la déconnexion en ligne peut échouer (réseau, session déjà expirée) : sur le téléphone, la personne est déconnectée quoi qu'il arrive
        await deconnecter().catch(() => undefined);
        setState({ compte: null, sauvegarde: false, sauvegardeLe: null });
        showToast('Vous êtes déconnectée');
        router.push('/compte', 'root', 'replace');
      } finally { occupe = false; }
    }));
  }
  return OFF(offs);
};

async function partager(texte: string, titre: string) {
  try { if (Capacitor.isNativePlatform()) await Share.share({ title: titre, text: texte, dialogTitle: titre }); else { await navigator.clipboard.writeText(texte); showToast('Texte copié'); } } catch { /* partage fermé */ }
}
async function signaler() {
  let v = 'navigateur'; try { if (Capacitor.isNativePlatform()) { const i = await CapApp.getInfo(); v = `${i.version} (${i.build})`; } } catch { /* inconnue */ }
  const t = await askText({ title: 'Signaler un problème', text: 'Dites ce que vous faisiez. Ce message ne contient aucune donnée de santé : n’en ajoutez pas.', initial: texteSignalement(v), ok: 'Partager' });
  if (t) { await partager(t, 'Signalement Kiva'); effacerPannes(); }
}
/** Un résumé court, relu avant l'envoi. Rien n'est partagé automatiquement. */
async function partagerResume() {
  const st = getState(), a = getAnalysis(st), p = getPregnancy(st), t0 = iso(today());
  const rdv = st.rdv.filter((r) => !r.fait && r.date >= t0).sort((x, y) => x.date.localeCompare(y.date))[0];
  const choix: [string, string][] = [];
  if (p && !p.overdue) choix.push(['Ma semaine de grossesse', `Je suis à ${p.weeks} semaines de grossesse.`]);
  if (rdv) choix.push(['Mon prochain rendez-vous', `Prochain rendez-vous : ${rdv.titre}, le ${jourMois(rdv.date)}.`]);
  if (a.fenetre && !a.bloque && a.etat === 'avant') choix.push(['Mes prochaines règles', `Mes règles sont attendues entre le ${jourMois(a.fenetre[0])} et le ${jourMois(a.fenetre[1])} (estimation).`]);
  if (!choix.length) { showToast('Rien à partager pour l’instant'); return; }
  const c = await askChoice({ title: 'Que partager ?', choices: choix.map(([n]) => n) });
  if (c === null) return;
  const t = await askText({ title: 'Relisez votre message', text: 'Vous choisirez ensuite la personne. Ce message ne se met pas à jour tout seul.', initial: tr(choix.find(([n]) => n === c)![1]), ok: 'Partager' });
  if (t) await partager(t, 'Partager un résumé');
}

/** Interrupteurs : mémorisés avec le téléphone. */
function switches(root: HTMLElement, prefix: string, onChange?: (label: string, on: boolean, eteindre: () => void) => void, offByDefault = false) {
  const offs: (() => void)[] = [];
  for (const lab of all(root, 'label')) {
    const input = lab.querySelector<HTMLInputElement>('input[type=checkbox]');
    if (!input) continue;
    const key = prefix + txt(lab.querySelector('span span') ?? lab).slice(0, 40);
    const saved = getState().rappels[key];
    if (saved !== undefined) input.checked = saved; else if (offByDefault) input.checked = false;
    const h = () => { const on = input.checked; setState({ rappels: { ...getState().rappels, [key]: on } }); onChange?.(txt(lab), on, () => { input.checked = false; setState({ rappels: { ...getState().rappels, [key]: false } }); }); };
    input.addEventListener('change', h); offs.push(() => input.removeEventListener('change', h));
  }
  return offs;
}

const Rappels: Behavior = (root, { router }) => {
  // rien n'est programmé tant que vous n'avez pas choisi : les interrupteurs démarrent éteints
  const offs = switches(root, 'rappel:', (label, on, eteindre) => {
    // l'autorisation est demandée dès le premier rappel allumé : sans elle, rien n'arriverait et rien ne le dirait
    if (on) void askNotificationPermission().then((ok) => { if (ok) void syncNotifications(); else { eteindre(); showToast('Autorisez les notifications dans les réglages du téléphone'); } });
    if (on && /^Rendez-vous médicaux/.test(label)) { const t = iso(today()), n = [...getState().rdv.filter((r) => !r.fait), ...getState().visites].filter((r) => r.date >= t).length; showToast(n ? `${n} rendez-vous à venir : Kiva vous préviendra la veille` : 'Notez un rendez-vous dans « Mon suivi » : Kiva vous préviendra la veille'); };
  }, true);
  const save = byText(root, 'a', /^Enregistrer/)[0];
  if (save) offs.push(intercept(save, async () => {
    if (Object.entries(getState().rappels).some(([k, v]) => v && k.startsWith('rappel:'))) {
      const ok = await askNotificationPermission();
      if (!ok) { showToast('Autorisez les notifications dans les réglages du téléphone'); return; }
    }
    await syncNotifications();
    showToast('Rappels enregistrés'); router.goBack();
  }));
  return OFF(offs);
};

async function faireSauvegarde(mdp: string): Promise<boolean> {
  const r = await sauvegarder(mdp);
  if (!r.ok) { if (!r.annule) showToast(r.message); return false; }
  setState({ sauvegardeLe: r.valeur }); showToast('Sauvegarde chiffrée enregistrée'); return true;
}
async function activerSauvegarde() {
  if (!getState().compte) { showToast('Connectez-vous d’abord à un compte (page Moi, ou écran Compte)'); return; }
  const ok = await askConfirm({ title: 'Sauvegarder sur votre compte ?', text: 'Une copie de vos données sera envoyée à Google (Firebase), hébergé hors du Cameroun. Elle est chiffrée sur votre téléphone avec un mot de passe que Kiva ne reçoit jamais : si vous le perdez, la sauvegarde sera illisible et personne ne pourra la récupérer. Version d’essai : n’utilisez que des données fictives.', ok: 'J’accepte' });
  if (!ok) return;
  const mdp = await askText({ title: 'Choisissez un mot de passe de sauvegarde', text: '8 caractères au moins. Différent de votre code. Notez-le : il ne peut pas être retrouvé.', secret: true, placeholder: 'Mot de passe', ok: 'Continuer' });
  if (!mdp) return;
  if (!motDePasseValide(mdp)) { showToast('Le mot de passe doit avoir au moins 8 caractères'); return; }
  const conf = await askText({ title: 'Confirmez le mot de passe', secret: true, placeholder: 'Mot de passe', ok: 'Sauvegarder' });
  if (conf === null) return;
  if (conf !== mdp) { showToast('Les deux mots de passe ne sont pas les mêmes'); return; }
  if (await faireSauvegarde(mdp)) setState({ sauvegarde: true });
}
async function arreterSauvegarde() {
  const c = await askChoice({ title: 'Arrêter la sauvegarde', text: 'Que faire de la copie chiffrée en ligne ?', choices: ['Supprimer la copie en ligne', 'Garder la copie en ligne'] });
  if (c === null) return;
  if (/^Supprimer/.test(c)) {
    const r = await supprimerCopie();
    if (!r.ok) { showToast(r.message); return; }
    showToast('Copie en ligne supprimée');
  }
  setState({ sauvegarde: false, sauvegardeLe: c.startsWith('Supprimer') ? null : getState().sauvegardeLe });
}
async function restaurerSauvegarde() {
  if (!getState().compte) { showToast('Connectez-vous d’abord à votre compte'); return; }
  const mdp = await askText({ title: 'Mot de passe de sauvegarde', text: 'Celui choisi quand vous avez activé la sauvegarde.', secret: true, placeholder: 'Mot de passe', ok: 'Chercher' });
  if (!mdp) return;
  const r = await lire(mdp);
  if (!r.ok) { if (!r.annule) showToast(r.message); return; }
  if ('aucune' in r.valeur) { showToast('Aucune sauvegarde trouvée sur ce compte'); return; }
  if ('mauvaisMotDePasse' in r.valeur) { showToast('Mot de passe incorrect, ou copie abîmée'); return; }
  const { restauration: s } = r.valeur;
  const quand = s.le ? new Date(s.le).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'fr-FR') : 'date inconnue';
  const ok = await askConfirm({ title: 'Restaurer cette sauvegarde ?', text: `Sauvegarde du ${quand} : ${s.entries.length} saisie${s.entries.length > 1 ? 's' : ''}. Elle remplacera les données actuelles de ce téléphone.`, ok: 'Restaurer' });
  if (!ok) return;
  if (!(await restoreData(s.entries, s.reglages))) { showToast('La restauration n’a pas pu se faire : vos données actuelles n’ont pas changé'); return; }
  setState({ sauvegarde: true, sauvegardeLe: s.le || null }); showToast('Sauvegarde restaurée');
}

const Reglages: Behavior = (root, { router }) => {
  const offs = switches(root, 'reglage:', (label, on) => {
    if (/^Suivre l.activité sexuelle/.test(label)) { setState({ intimite: on }); return; }
    if (/^Sauvegarde chiffrée/.test(label)) {
      const cb = byText(root, 'label', /^Sauvegarde chiffrée/)[0]?.querySelector('input');
      if (cb) cb.checked = getState().sauvegarde;
      void (on ? activerSauvegarde() : arreterSauvegarde());
      return;
    }
    if (/^Icône discrète/.test(label)) {
      void (async () => {
        const ok = await changerIcone(on);
        if (!ok) { setState({ iconeDiscrete: false }); showToast(surIphone() ? 'Sur iPhone, le nom d’une application ne peut pas changer' : 'Ce changement n’est possible que sur le téléphone'); return; }
        setState({ iconeDiscrete: on });
        showToast(on ? 'L’application s’appelle maintenant « Notes » sur votre écran d’accueil' : 'L’application s’appelle de nouveau Kiva');
      })();
      return;
    }
    if (/^Empreinte digitale/.test(label)) {
      void (async () => {
        if (!on) { setState({ empreinte: false }); return; }
        if (!getState().code) { showToast('Activez d’abord le code de verrouillage'); return; }
        if (!(await empreinteDisponible())) { showToast('Aucune empreinte n’est enregistrée sur ce téléphone'); return; }
        if (!(await demanderEmpreinte('Confirmez avec votre empreinte'))) return;
        setState({ empreinte: true }); showToast('Empreinte activée : le code reste possible');
      })();
      return;
    }
    if (!/^Code de verrouillage/.test(label)) return;
    // le code n'est actif qu'une fois choisi : on repasse l'interrupteur à son état réel, puis on ouvre l'écran du code
    const cb = byText(root, 'label', /^Code de verrouillage/)[0]?.querySelector('input');
    if (cb) cb.checked = getState().code;
    lock.mode = on ? 'set' : 'disable';
    router.push('/code', 'forward');
  });
  const code = byText(root, 'label', /^Code de verrouillage/)[0]?.querySelector('input');
  const intim = byText(root, 'label', /^Suivre l.activité sexuelle/)[0]?.querySelector('input');
  const empr = byText(root, 'label', /^Empreinte digitale/)[0]?.querySelector('input');
  const icone = byText(root, 'label', /^Icône discrète/)[0]?.querySelector('input');
  const sauv = byText(root, 'label', /^Sauvegarde chiffrée/)[0]?.querySelector('input');
  const sauvSous = byText(root, 'label', /^Sauvegarde chiffrée/)[0]?.querySelectorAll('span span')[1] as HTMLElement | undefined;
  const sync = () => {
    if (sauv) sauv.checked = getState().sauvegarde;
    if (sauvSous) sauvSous.textContent = getState().sauvegardeLe ? `Dernière copie : ${new Date(getState().sauvegardeLe!).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'fr-FR')}` : 'Désactivée par défaut';
    if (code) code.checked = getState().code; if (intim) intim.checked = getState().intimite; if (empr) empr.checked = getState().empreinte; if (icone) icone.checked = getState().iconeDiscrete; };
  sync(); offs.push(subscribe(sync));
  const change = byText(root, 'a', /^Changer le code/)[0];
  if (change) offs.push(intercept(change, () => {
    if (!getState().code) { showToast('Activez d’abord le code de verrouillage'); return; }
    lock.mode = 'change'; router.push('/code', 'forward');
  }));
  const maintenant = byText(root, 'a', /^Sauvegarder maintenant/)[0];
  if (maintenant) offs.push(intercept(maintenant, async () => {
    if (!getState().sauvegarde) { showToast('Activez d’abord la sauvegarde chiffrée'); return; }
    const mdp = await askText({ title: 'Mot de passe de sauvegarde', text: 'Celui que vous avez choisi pour la sauvegarde.', secret: true, placeholder: 'Mot de passe', ok: 'Sauvegarder' });
    if (!mdp) return;
    await faireSauvegarde(mdp);
  }));
  const restaurer = byText(root, 'a', /^Restaurer ma sauvegarde/)[0];
  if (restaurer) offs.push(intercept(restaurer, () => { void restaurerSauvegarde(); }));
  const exp = byText(root, 'a', /^Exporter mes données/)[0];
  if (exp) offs.push(intercept(exp, async () => {
    const ok = await askConfirm({ title: 'Exporter vos données ?', text: 'Le fichier n’est pas chiffré : toute personne qui l’ouvre peut lire vos données de santé. Gardez-le en lieu sûr. Votre compte, les numéros de vos proches, votre code et votre texte privé n’y figurent pas.', ok: 'Exporter' });
    if (!ok) return;
    try { await exportData(); showToast('Fichier prêt'); } catch { showToast('L’export n’a pas pu se faire'); }
  }));
  // [NOUVEAU] importer un fichier exporté, et lire la politique de confidentialité
  if (exp) {
    const ligne = (titre: string, sous: string, fn: () => void) => { const c = exp.cloneNode(true) as HTMLElement; c.dataset.nv = '1'; c.removeAttribute('href'); c.style.cursor = 'pointer'; const [a, b] = c.querySelectorAll('span span') as unknown as HTMLElement[]; a.textContent = titre; b.textContent = sous; offs.push(() => c.remove(), intercept(c, fn)); return c; };
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'application/json,.json'; f.hidden = true; f.dataset.importer = '1'; root.appendChild(f); offs.push(() => f.remove());
    f.onchange = () => { const x = f.files?.[0]; f.value = ''; if (x) void importer(x); };
    exp.after(ligne('Importer mes données', 'Depuis un fichier exporté par Kiva', () => f.click()));
    root.querySelector('a[href="/tabs/moi/supprimer"]')?.before(ligne('Politique de confidentialité', 'Ce que Kiva fait de vos données', () => router.push('/politique-de-confidentialite', 'forward')));
  }
  return OFF(offs);
};
async function importer(x: File) {
  if (x.size > 20_000_000) { showToast('Ce fichier est trop grand'); return; }
  const s = readExport(await x.text().catch(() => ''));
  if (!s) { showToast('Ce fichier n’est pas un export de Kiva'); return; }
  const n = s.entries.length;
  const ok = await askConfirm({ title: 'Importer ces données ?', text: `${n} saisie${n > 1 ? 's' : ''} dans ce fichier. Elles remplaceront les données actuelles de ce téléphone.`, ok: 'Importer' });
  if (!ok) return;
  // un export ne contient ni les proches, ni le numéro de la sage-femme, ni le texte privé : ceux de ce téléphone restent
  const { contacts, sageFemme, ressenti } = getState();
  showToast((await restoreData(s.entries, { contacts, sageFemme, ressenti, ...s.reglages })) ? 'Vos données sont importées' : 'L’import n’a pas pu se faire : vos données actuelles n’ont pas changé');
}

const Supprimer: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const keep = byText(root, 'a', /^Garder mon compte/)[0];
  if (keep) offs.push(intercept(keep, () => router.goBack()));
  const del = byText(root, 'a', /^Supprimer définitivement/)[0];
  if (del) offs.push(intercept(del, async () => {
    const c0 = getState(), c = c0.compte;
    // avec un compte : réauthentification, suppression du compte en ligne, puis effacement local. Rien n'est effacé si le compte n'a pas pu être supprimé.
    if (c) {
      let mdp = '';
      let reconnectee = false;
      if (c.code) {
        // compte par code e-mail : pas de mot de passe ; un nouveau code prouve que c'est bien vous
        const e = await demanderCode(c.email);
        if (!e.ok) { showToast(e.message); return; }
        const saisi = await askText({ title: 'Code reçu par mail', text: `Pour supprimer votre compte, saisissez le code envoyé à ${masquer(c.email)}.`, placeholder: '6 chiffres', ok: 'Supprimer' });
        if (!saisi) return;
        const v = await verifierCode(saisi.replace(/\D/g, ''));
        if (!v.ok) { showToast(v.message); return; }
        reconnectee = true;
      } else if (!c.google) { const v = await askText({ title: 'Votre mot de passe', text: 'Pour supprimer votre compte, confirmez votre mot de passe.', secret: true, placeholder: 'Mot de passe', ok: 'Supprimer' }); if (!v) return; mdp = v; }
      const jamais = !c0.sauvegarde && !c0.sauvegardeLe; // aucune copie en ligne faite depuis ce téléphone
      let copie = ''; // pourquoi la copie n'a pas pu être effacée
      let r = await supprimerCompteEnLigne(c.google, c.email, mdp, c.uid, async (uid) => {
        const x = await supprimerCopie(uid, jamais ? 15_000 : undefined);
        if (x.ok || /pas encore créée/.test(x.message) || (jamais && /refusé/i.test(x.message))) return '';
        return (copie = x.message || 'Pas de réponse');
      }, reconnectee);
      // la base en ligne ne répond pas : une personne sans sauvegarde doit quand même pouvoir supprimer son compte
      if (!r.ok && copie && jamais) {
        if (!(await askConfirm({ title: 'Supprimer quand même ?', text: 'Kiva n’a pas pu vérifier s’il existe une copie en ligne de vos données. Vous n’en avez pas fait depuis ce téléphone. Si vous en aviez fait une avec un autre téléphone, elle resterait en ligne, chiffrée, et vous ne pourriez plus l’effacer.', ok: 'Supprimer' }))) return;
        r = await supprimerCompteEnLigne(c.google, c.email, mdp, c.uid, undefined, true);
      }
      if (!r.ok) { if (!r.annule) showToast(r.message); return; }
      setState({ compte: null }); // le compte n'existe plus : si la suite échoue, un nouvel essai n'efface que le téléphone
    }
    try { await wipeState(); } catch { showToast('L’effacement n’a pas pu se faire. Réessayez.'); return; }
    router.push('/splash', 'root', 'replace'); window.setTimeout(() => showToast('Toutes vos données ont été effacées'), 400);
  }));
  return OFF(offs);
};

const MiseAJour: Behavior = (root, { router }) => {
  const offs: (() => void)[] = [];
  const ok = byText(root, 'a', /^Mettre à jour/)[0];
  const later = byText(root, 'a', /^Plus tard/)[0];
  const texte = ok?.firstChild as Text | null;
  const normal = (texte && origine.get(texte)) || texte?.textContent || 'Mettre à jour';
  let occupe = false;
  // [NOUVEAU] numéro et taille de la version annoncée
  const info = etat.maj;
  const p = byText(root, 'p', /^Elle corrige/)[0];
  if (p && info) {
    const v = document.createElement('p'); v.dataset.nv = '1';
    v.style.cssText = 'margin:0;font-size:13px;font-weight:800;color:#121F49';
    v.textContent = `Version ${info.version}${info.taille ? ` · ${enMo(info.taille)}` : ''}`;
    p.after(v); offs.push(() => v.remove());
  }
  const etiquette = (t: string) => { if (texte) texte.textContent = t; };
  // téléchargement dans l'application, vérification du fichier, puis installation par Android
  if (ok) offs.push(intercept(ok, async () => {
    if (occupe) return;
    occupe = true; // pris tout de suite : un deuxième appui ne lance rien
    try {
      if (!info) { showToast('Kiva est à jour'); router.goBack(); return; }
      if (!installationPossible()) { await ouvrirLien(info.apkUrl); return; }
      if (!(await autorise())) {
        const go = await askConfirm({ title: 'Autoriser l’installation', text: 'Android demande votre accord pour que Kiva installe sa mise à jour. Une page de réglages va s’ouvrir : activez « Autoriser depuis cette source », puis revenez dans Kiva et appuyez de nouveau sur « Mettre à jour ».', ok: 'Ouvrir les réglages' });
        if (go) await ouvrirReglagesInstallation();
        return;
      }
      ok.style.opacity = '.7'; etiquette('Téléchargement… 0 %');
      const r = await telechargerEtInstaller(info, (pct) => etiquette(`Téléchargement… ${pct} %`));
      if (!r.ok) showToast(r.message);
    } finally { occupe = false; ok.style.opacity = ''; etiquette(normal); }
  }));
  if (later) offs.push(intercept(later, () => { if (occupe) { showToast('Téléchargement en cours'); return; } etat.majRefusee = true; router.goBack(); }));
  return OFF(offs);
};

const Objectif2: Behavior = (root, ctx) => {
  // depuis Moi, « Continuer » enregistre le choix et revient au profil
  const go = byText(root, 'a', /^Continuer/)[0];
  if (!go || !getState().onboarded) return;
  const btns = all(root, 'button[aria-pressed]');
  // l'objectif en cours est coché : sinon « Continuer » le changeait sans prévenir
  const st = getState(), dernier = /perte/.test(st.objectif ?? '') && st.mode === 'cycle' ? 4 : Math.max(0, (['cycle', 'conception', 'grossesse', 'naissance'] as Mode[]).indexOf(st.mode));
  let choisi = dernier, touche = false;
  const offChoix = choice(btns, dernier, (i) => { choisi = i; touche = true; });
  const off = intercept(go, async () => {
    if (choisi === dernier && !(touche && choisi === 4)) { ctx.router.goBack(); return; }
    const sel = all(root, 'button[aria-pressed=true]')[0];
    const label = sel ? txt(sel) : '';
    const mode: Mode = /grossesse/.test(label) ? 'grossesse' : /accouchement/.test(label) ? 'naissance' : /bébé/.test(label) ? 'conception' : 'cycle';
    // « Après une perte » : rien ne change tant que la personne n'a pas confirmé ses choix
    if (/perte/.test(label)) { ctx.router.push('/perte', 'forward'); return; }
    // une grossesse reste ouverte : on demande ce qu'elle devient au lieu de la laisser derrière
    if (getState().lmp && mode !== 'grossesse') {
      const f = await fermerGrossesse(ctx.router);
      if (f === 'perte') return;
      if (f === null) { ctx.router.goBack(); return; }
      if (f === 'naissance') { showToast('Objectif mis à jour'); ctx.router.goBack(); return; }
    }
    if (mode === 'conception' && hormonale(getState().contraception)) {
      const c = await askChoice({ title: 'Votre contraception', text: 'Avec une contraception hormonale, Kiva n’affiche pas de jours favorables. L’avez-vous arrêtée ?', choices: ['Oui, je l’ai arrêtée', 'Pas encore'] });
      if (c === null) return;
      if (/^Oui/.test(c)) setState({ contraception: null, cycleDepuis: iso(today()), rappels: { ...getState().rappels, [KEYS.contraception]: false } });
    }
    setState({ mode, objectif: label });
    showToast('Objectif mis à jour'); ctx.router.goBack();
  });
  return () => { off(); offChoix(); };
};



/** [NOUVEAU] « Parler à une sage-femme » : le numéro est saisi par vous, gardé sur le téléphone ; appel ou SMS en un geste. */
const Soutien: Behavior = (root) => {
  const a = byText(root, 'a', /^Parler à une sage-femme/)[0];
  if (!a) return;
  return intercept(a, async () => {
    let tel = getState().sageFemme;
    if (!tel) {
      const saisi = await askText({ title: 'Le numéro de votre sage-femme', placeholder: 'Par exemple 6 12 34 56 78', ok: 'Enregistrer' });
      if (saisi === null) return;
      const n = normalizePhone(saisi);
      if (!n) { showToast('Ce numéro ne semble pas correct'); return; }
      setState({ sageFemme: n }); tel = n;
    }
    const c = await askChoice({ title: 'Parler à une sage-femme', text: `${tel}. En cas de danger immédiat : pompiers 118, police 117, gendarmerie 113.`, choices: ['Appeler', 'Envoyer un SMS', 'Changer le numéro'] });
    if (c === 'Appeler') window.location.href = `tel:${tel}`;
    else if (c === 'Envoyer un SMS') window.location.href = `sms:${tel}`;
    else if (c === 'Changer le numéro') setState({ sageFemme: '' });
  });
};

/** [NOUVEAU] « Ma maternité » : nom et téléphone gardés ici, donc visibles sans réseau ; la carte demande une connexion. */
const Aide: Behavior = (root, { router }) => {
  const ref = byText(root, 'a', /^J.ai un symptôme/)[0]; if (!ref) return;
  let c = document.createElement('div');
  const modifier = async () => {
    const nom = await askText({ title: 'Ma maternité ou mon centre de santé', placeholder: 'Le nom et le quartier', initial: getState().lieu?.nom, ok: 'Continuer' });
    if (!nom) return;
    const tel = await askText({ title: 'Son numéro de téléphone', text: 'Facultatif. Il est écrit dans votre carnet.', placeholder: 'Par exemple 6 12 34 56 78', initial: getState().lieu?.tel, ok: 'Enregistrer' });
    if (tel === null) return;
    const n = tel ? normalizePhone(tel) : '';
    if (tel && !n) showToast('Ce numéro ne semble pas correct : seul le nom est gardé');
    setState({ lieu: { nom: nom.slice(0, 80), tel: n || '' } });
  };
  const render = () => {
    const l = getState().lieu;
    const n = carte({ bg: '#CDD9CE', titre: l ? l.nom : 'Ma maternité', texte: l ? (l.tel || 'Aucun numéro noté') : 'Notez où aller en cas de besoin : ce sera visible même sans réseau.', boutons: [...(l?.tel ? [['Appeler', () => { window.location.href = `tel:${l.tel}`; }] as [string, () => void]] : []), [l ? 'Modifier' : 'Noter', () => { void modifier(); }], ['Chercher un centre de santé', () => router.push('/aide/centres', 'forward')]] });
    if (c.parentElement) c.replaceWith(n); else ref.before(n); c = n as HTMLDivElement;
  };
  render(); const un = subscribe(render);
  return () => { un(); c.remove(); };
};

const Retry: Behavior = (root, { router }) => {
  const a = byText(root, 'a', /Réessayer/)[0];
  return a ? intercept(a, async () => {
    if (await enLigne()) { showToast('Connexion rétablie'); router.goBack(); } else showToast('Toujours hors connexion. Kiva marche quand même.');
  }) : undefined;
};

const Vide: Behavior = (root, { router }) => {
  const a = byText(root, 'a', /^Je ne m.en souviens pas/)[0];
  if (!a) return;
  return intercept(a, () => { setState({ calendrierOuvert: true }); router.push('/tabs/calendrier', 'root', 'replace'); });
};

export const autres: Record<string, Behavior> = {
  Vide, Aide, Soutien, Profil, Rappels, Reglages, Supprimer, MiseAJour, Code, Objectif2, HorsLigne: Retry, Erreur: Retry };
