// Les questions que Kiva pose au lieu de deviner : saignements, fin de grossesse, contraception, étape de vie.
// TEXTES D'EXEMPLE, NON VALIDÉS par un professionnel de santé. Aucun diagnostic.
import { addEntries, undoLast, cancelPregnancy, getState, lastPeriodStart, reglesRevenues, setState, SAIGNEMENT_GROSSESSE, type Entry } from '../data/store';
import { iso, today } from '../data/dates';
import { askChoice, askConfirm, askDate, askInfo, askText } from '../components/prompt';
import { showToast } from '../components/toast';
import { askNotificationPermission } from '../data/notifs';
import { KEYS } from '../domain/reminders';
import { gap, type Nature } from '../domain/periods';
import { enceinte, typeSaignement } from '../domain/situation';
import { hormonale, METHODES, type Contraception, type Rythme } from '../domain/contraception';
import { FIEVRE, UN_AN } from '../domain/seuils';
import { alerterTemperature, suivie } from './alertes';
import type { Etape } from '../domain/cycle';
import { babyIsBorn } from './naissance';
import type { Router } from './dom';

export const EXEMPLE = 'Texte d’exemple, non validé par un professionnel de santé.';
type Nouvelle = Omit<Entry, 'id'>;
const APPEL = 'Appeler le 118', NOTER = 'Noter ce saignement';
export const SUITES = 'Saignement après l’accouchement', APRES_PERTE = 'Saignement après une perte';
const appeler = (n: string) => { window.location.href = `tel:${n}`; };

/** Grossesse ouverte : que devient-elle ? Renvoie ce qui a été choisi, ou null si rien ne change. */
export async function fermerGrossesse(router: Router): Promise<'naissance' | 'perte' | 'erreur' | null> {
  const c = await askChoice({ title: 'Où en est votre grossesse ?', text: 'Kiva suit encore une grossesse. Cette réponse évite des prévisions fausses.', choices: ['Je suis toujours enceinte', 'Mon bébé est né', 'Ma grossesse s’est arrêtée', 'Je l’avais notée par erreur'] });
  if (c === 'Mon bébé est né') return (await babyIsBorn()) ? 'naissance' : null;
  if (c === 'Ma grossesse s’est arrêtée') { router.push('/perte', 'forward'); return 'perte'; }
  if (c !== 'Je l’avais notée par erreur') return null;
  const notes = getState().entries.some((e) => e.kind === 'saignement' && e.label === SAIGNEMENT_GROSSESSE);
  let enRegles = false;
  if (notes) {
    const r = await askChoice({ title: 'Les saignements déjà notés', text: 'Vous aviez noté un saignement pendant ce suivi. Était-ce vos règles ?', choices: ['Oui, mes règles', 'Non, un autre saignement'] });
    if (r === null) return null;
    enRegles = /^Oui/.test(r);
  } else if (!(await askConfirm({ title: 'Retirer cette grossesse ?', text: 'Le suivi du cycle reprendra avec les règles déjà notées.', ok: 'Retirer' }))) return null;
  cancelPregnancy(enRegles);
  showToast('Le suivi du cycle a repris');
  return 'erreur';
}

/** Un flux abondant : une seule question, puis un conseil clair. La saisie est toujours gardée. */
async function tropAbondant(): Promise<boolean> {
  const c = await askChoice({ title: 'Saignement abondant', text: 'Devez-vous changer de protection toutes les heures, ou presque ?', choices: ['Oui', 'Non'] });
  return c === 'Oui';
}
async function conseilAbondant() {
  const c = await askChoice({ title: 'Voyez un soignant aujourd’hui', text: `Un saignement aussi abondant doit être vu sans attendre dans un centre de santé. Si vous avez des vertiges, si vous êtes très faible ou proche du malaise, appelez le 118.\n\n${EXEMPLE}`, choices: [APPEL, 'J’ai compris'] });
  if (c === APPEL) appeler('118');
}

/**
 * Enregistre un ou plusieurs jours de saignement après avoir vérifié la situation :
 * pendant une grossesse, après un accouchement ou une perte, ce ne sont pas des règles.
 * Renvoie « note » (saisie faite), « ailleurs » (saisie faite ou parcours ouvert sur un autre écran) ou null (rien n'est noté).
 * Sans question à poser, la saisie est immédiate.
 */
export async function enregistrerRegles(es: Nouvelle[], router: Router): Promise<'note' | 'ailleurs' | null> {
  const st = getState(), revenues = reglesRevenues(st);
  const types = es.map((e) => typeSaignement(st, e.date, revenues));
  const en = (label: string, garder: (i: number) => boolean) => es.map((e, i) => (garder(i) ? { ...e, kind: 'saignement' as const, label } : e));
  if (types.includes('grossesse')) {
    const avant = 'Ces règles datent d’avant ma grossesse', plus = 'Je ne suis pas ou plus enceinte';
    const c = await askChoice({
      title: 'Saignement pendant la grossesse',
      text: `Un saignement pendant la grossesse doit être vu sans attendre, même s’il est léger. Allez à la maternité ou au centre de santé le plus proche. En cas de danger, appelez le 118.\n\n${EXEMPLE}`,
      choices: [APPEL, NOTER, ...(st.lmp ? [] : [avant]), plus],
    });
    if (c === null) return null;
    if (c === avant) { addEntries(es); return 'note'; }
    if (c === plus) {
      const f = await fermerGrossesse(router);
      if (f === 'erreur' || f === 'naissance') return enregistrerRegles(es, router);
      if (f === 'perte') { addEntries(en(APRES_PERTE, (i) => types[i] === 'grossesse')); return 'ailleurs'; }
      return null;
    }
    addEntries(en(SAIGNEMENT_GROSSESSE, (i) => types[i] === 'grossesse'));
    router.push('/aide/signes', 'forward');
    if (c === APPEL) appeler('118');
    return 'ailleurs';
  }
  const naissance = types.some((t) => t.startsWith('suites')), perte = types.some((t) => t.startsWith('perte'));
  if (naissance || perte) {
    const label = naissance ? SUITES : APRES_PERTE;
    let regles = false;
    if (types.some((t) => t.endsWith('ou-regles'))) {
      const c = await askChoice({ title: 'Ce saignement', text: naissance ? 'Après un accouchement, les saignements peuvent durer plusieurs semaines. Que voulez-vous noter ?' : 'Après une perte, des saignements peuvent durer quelque temps. Que voulez-vous noter ?', choices: [label, 'Mes règles sont revenues'] });
      if (c === null) return null;
      regles = c === 'Mes règles sont revenues';
    }
    const premiere = !st.entries.some((e) => e.kind === 'saignement' && e.label === label);
    if (regles) {
      const natures = { ...st.natures }; es.forEach((e, i) => { if (types[i].endsWith('ou-regles')) natures[e.date] = 'regles'; });
      setState({ natures }); addEntries(en(label, (i) => types[i] !== 'regles' && !types[i].endsWith('ou-regles')));
    } else addEntries(en(label, (i) => types[i] !== 'regles'));
    if (es.some((e) => e.flux === 'abondant') && (await tropAbondant())) await conseilAbondant();
    else if (premiere && !regles) await askInfo({ title: 'À surveiller', text: `Consultez sans attendre si le saignement augmente, si vous remplissez une protection en moins d’une heure, si vous perdez de gros caillots, si les pertes sentent mauvais, ou si vous avez de la fièvre.\n\n${EXEMPLE}`, ok: 'J’ai compris' });
    return 'note';
  }
  const der = lastPeriodStart(st), unAn = st.etape === 'transition' && !!der && gap(es[0].date, der) >= UN_AN;
  addEntries(es); // enregistré avant toute question : rien ne se perd si l'application est fermée
  if (es.some((e) => e.flux === 'abondant') && (await tropAbondant())) {
    // une seule série, pour que « Annuler la saisie » retire tout
    undoLast(); addEntries([...es, { date: es[es.length - 1].date, kind: 'symptomes', label: 'Symptômes', detail: 'Saignement très abondant' }]);
    await conseilAbondant();
  }
  else if (unAn) await askInfo({ title: 'À montrer à un soignant', text: `Un saignement qui revient après un an sans règles doit être montré à un professionnel de santé, même s’il est léger.\n\n${EXEMPLE}`, ok: 'J’ai compris' });
  return 'note';
}

/** Réponse à « était-ce le début de vos règles ? » */
export const repondreNature = (dates: string[], n: Nature) => setState({ natures: { ...getState().natures, ...Object.fromEntries(dates.map((d) => [d, n])) } });

/** « Mes règles sont finies » : on demande le dernier jour, sans l'inventer. */
export async function finirRegles(debut: string) {
  const d = await askDate({ title: 'Dernier jour de vos règles', min: debut, max: iso(today()), initial: iso(today()), ok: 'Enregistrer' });
  if (!d || d === 'alt') return;
  if (d.value < debut || d.value > iso(today())) { showToast('Cette date n’est pas possible'); return; }
  setState({ finRegles: { ...getState().finRegles, [debut]: d.value } }); showToast('Fin des règles notée');
}

/** Plus de 90 jours sans règles notées : on demande pourquoi au lieu de compter un retard. */
export async function questionAbsence(router: Router) {
  const c = await askChoice({ title: 'Que s’est-il passé ?', text: 'Votre réponse aide Kiva à ne rien prévoir de faux.', choices: ['J’ai eu des règles sans les noter', 'Je suis enceinte', 'J’ai accouché', 'Je prends une contraception', 'Mes cycles changent avec l’âge', 'Je n’ai pas eu de règles'] });
  if (!c) return;
  if (/^J’ai eu/.test(c)) router.push('/tabs/calendrier', 'root', 'replace');
  else if (/^Je suis enceinte/.test(c)) setState({ mode: 'grossesse' });
  else if (/^J’ai accouché/.test(c)) await babyIsBorn();
  else if (/^Je prends/.test(c)) await choisirContraception();
  else if (/^Mes cycles/.test(c)) await definirEtape('transition');
  else await askInfo({ title: 'Plus de 90 jours sans règles', text: `Si une grossesse est possible, faites un test. Sinon, prenez rendez-vous avec un professionnel de santé pour en parler : ce n’est pas forcément grave, mais cela mérite un avis.\n\n${EXEMPLE}` });
}

const RYTHMES: [string, Rythme][] = [['21 jours, puis 7 jours de pause', '21+7'], ['24 jours, puis 4 jours de pause', '24+4'], ['Sans pause', 'continu']];
const PROCHAIN = 'Elle est souvent écrite sur votre carte. Kiva ne la calcule pas à votre place.';
/** Choix de la contraception et de ses dates. */
export async function choisirContraception(): Promise<boolean> {
  const st = getState(), t = iso(today());
  const nom = await askChoice({ title: 'Ma contraception', text: 'Kiva adapte ses prévisions à votre méthode. Cette information reste sur ce téléphone.', choices: METHODES.map(([, n]) => n) });
  const methode = METHODES.find(([, n]) => n === nom)?.[0];
  if (!methode) return false;
  let c: Contraception | null = methode === 'autre' ? null : { methode, debut: t };
  if (methode === 'pilule' || methode === 'patch') {
    const r = await askChoice({ title: 'Votre rythme', text: 'Avec une plaquette de 28 comprimés, comptez les comprimés sans hormone comme des jours de pause.', choices: RYTHMES.map(([n]) => n) });
    if (r === null) return false;
    const d = await askDate({ title: methode === 'pilule' ? 'Premier jour de la plaquette en cours' : 'Premier jour du cycle en cours', max: t, initial: t, ok: 'Continuer' });
    if (!d || d === 'alt') return false;
    c = { methode, debut: d.value, rythme: RYTHMES.find(([n]) => n === r)![1] };
  } else if (methode === 'injection' || methode === 'implant' || methode.startsWith('sterilet')) {
    const d = await askDate({ title: methode === 'injection' ? 'Date de la dernière injection' : 'Date de la pose', max: t, alt: 'Je ne la connais pas', ok: 'Continuer' });
    if (d === null) return false;
    const p = await askDate({ title: methode === 'injection' ? 'Date de la prochaine injection' : 'Date de remplacement prévue', text: PROCHAIN, min: t, alt: 'Je ne la connais pas', ok: 'Enregistrer' });
    if (p === null) return false;
    c = { methode, debut: d === 'alt' ? t : d.value, ...(p !== 'alt' ? { prochain: p.value } : {}) };
  }
  // après l'arrêt d'une méthode hormonale, les cycles d'avant ne servent plus : on attend les prochaines règles
  const arret = hormonale(st.contraception) && !hormonale(c) && gap(t, st.contraception!.debut) >= 28;
  setState({ contraception: c, ...(arret ? { cycleDepuis: t } : {}), ...(c && hormonale(c) && getState().mode === 'conception' ? { mode: 'cycle' as const } : {}) });
  const rappelPossible = !!c && (c.methode === 'pilule' || !!c.prochain);
  if (!rappelPossible) { setState({ rappels: { ...getState().rappels, [KEYS.contraception]: false } }); showToast('Contraception enregistrée'); return true; }
  const oui = await askConfirm({ title: 'Vous le rappeler ?', text: c!.methode === 'pilule' ? 'Une notification discrète, chaque jour vers 20 h 30. L’heure se change dans « Mes rappels ».' : 'Une notification discrète, avant la date et le jour même.', ok: 'Oui, me rappeler' });
  const ok = oui && (await askNotificationPermission());
  if (oui && !ok) showToast('Autorisez les notifications dans les réglages du téléphone'); else showToast('Contraception enregistrée');
  setState({ rappels: { ...getState().rappels, [KEYS.contraception]: ok } });
  return true;
}

const ETAPES: [string, Etape | null][] = [['Mes règles ont commencé il y a moins de 3 ans', 'debut'], ['Mes cycles sont installés', 'installe'], ['Mes cycles changent avec l’âge', 'transition'], ['Je préfère ne pas préciser', null]];
export const nomEtape = (e: Etape | null) => (e ? ETAPES.find(([, k]) => k === e)![0] : 'Non précisée');
export async function definirEtape(e: Etape | null) {
  setState({ etape: e });
  if (e === 'debut') await askInfo({ title: 'Les premières années', text: `Au début, les cycles sont souvent irréguliers : Kiva montre des dates plus larges et n’affiche pas de jours fertiles. Parlez à un adulte de confiance ou à un soignant si vos règles durent plus de 8 jours, si elles vous empêchent d’aller en cours, ou si elles s’arrêtent plus de 3 mois.\n\n${EXEMPLE}` });
  else if (e === 'transition') await askInfo({ title: 'Quand les cycles changent', text: `Les cycles peuvent se raccourcir, s’espacer ou s’arrêter. Kiva n’affiche plus de jours fertiles, mais une grossesse reste possible. Vous pouvez noter les bouffées de chaleur et les sueurs dans Symptômes. Montrez à un soignant tout saignement très abondant, ou qui revient après un an sans règles.\n\n${EXEMPLE}` });
  else showToast('Votre choix est enregistré');
}
export async function choisirEtape() {
  const c = await askChoice({ title: 'Mon étape de vie', text: 'Cette réponse est facultative. Elle rend les dates plus justes.', choices: ETAPES.map(([n]) => n) });
  if (c !== null) await definirEtape(ETAPES.find(([n]) => n === c)![1]);
}

/** Allaitement et retour des règles. */
export async function choisirAllaitement() {
  const c = await askChoice({ title: 'Allaitement et retour des règles', text: 'Comment nourrissez-vous votre bébé ?', choices: ['Au sein seulement', 'Au sein et autrement', 'Sans allaiter'] });
  if (!c) return;
  const a = c === 'Au sein seulement' ? 'complet' : c === 'Au sein et autrement' ? 'partiel' : 'non';
  setState({ allaitement: a });
  const T = {
    complet: 'Les règles reviennent souvent plus tard quand on allaite. L’allaitement ne protège d’une grossesse que si trois conditions sont réunies : vos règles ne sont pas revenues, le bébé est nourri au sein jour et nuit sans autre aliment, et il a moins de 6 mois.',
    partiel: 'Vos règles peuvent revenir à tout moment. L’allaitement partiel ne suffit pas à éviter une grossesse.',
    non: 'Les règles peuvent revenir dès les premières semaines. Une grossesse est possible avant leur retour.',
  }[a];
  await askInfo({ title: 'Retour des règles', text: `${T}\n\nParlez de contraception avec votre sage-femme si vous ne souhaitez pas de grossesse maintenant.\n\n${EXEMPLE}` });
}

/** Après « Non protégé » : information sur les délais, sans jugement. Rien n'est affiché si une grossesse est en cours ou souhaitée. */
export async function rapportNonProtege(date: string) {
  const st = getState();
  if (enceinte(st) || gap(iso(today()), date) > 5 || st.mode === 'conception') return;
  const pris = 'Noter une contraception d’urgence';
  const grossesse = hormonale(st.contraception) || st.contraception?.methode === 'sterilet-cuivre' ? '' : 'Si vous ne souhaitez pas de grossesse, une contraception d’urgence peut être utilisée dans les 3 à 5 jours selon la méthode. Plus elle est prise tôt, mieux elle agit. Demandez en pharmacie ou au centre de santé.\n\n';
  // protégée d'une grossesse par sa méthode : l'information n'est montrée que la première fois
  if (!grossesse && st.entries.filter((e) => e.kind === 'intimite' && e.detail === 'Non protégé').length > 1) return;
  const c = await askChoice({ title: 'Si vous en avez besoin', text: `${grossesse}En cas de risque de VIH, un traitement d’urgence existe : il faut le demander le plus vite possible, au plus tard dans les 72 heures. Si on vous a forcée, vous pouvez trouver de l’aide dans « Aide et urgence ».\n\n${EXEMPLE}`, choices: [...(grossesse ? [pris] : []), 'Fermer'] });
  if (c === pris) { addEntries([{ date: iso(today()), kind: 'intimite', label: 'Intimité', detail: 'Contraception d’urgence' }]); showToast('Noté. Vos règles peuvent venir plus tôt ou plus tard ce mois-ci'); }
}

/** Projet bébé : test d'ovulation, température, conseils. */
export async function noterTestOvulation(date: string): Promise<boolean> {
  const c = await askChoice({ title: 'Test d’ovulation', text: 'Quel est le résultat ?', choices: ['Positif', 'Négatif'] });
  if (!c) return false;
  addEntries([{ date, kind: 'test', label: 'Test d’ovulation', detail: c }]); return true;
}
const GLAIRE: [string, string][] = [['Sèche ou absente', ''], ['Collante', ''], ['Crémeuse', ''], ['Transparente et élastique', 'Souvent un signe des jours les plus favorables. Cela reste une estimation.'], ['Avec une odeur ou des démangeaisons', 'Cela peut venir d’une infection : parlez-en à un professionnel de santé.']];
/** Observation facultative, pour le projet de bébé. Elle ne change pas les prévisions. */
export async function noterGlaire(date: string): Promise<boolean> {
  const c = await askChoice({ title: 'Vos pertes aujourd’hui', choices: GLAIRE.map(([n]) => n) });
  if (c === null) return false;
  addEntries([{ date, kind: 'note', label: 'Glaire', detail: `Glaire : ${c.toLowerCase()}` }]);
  const t = GLAIRE.find(([n]) => n === c)![1]; if (t) await askInfo({ title: c, text: `${t}\n\n${EXEMPLE}` });
  return true;
}
export async function noterTemperature(date: string, router: Router): Promise<boolean> {
  const projet = getState().mode === 'conception';
  const v = await askText({ title: projet ? 'Température au réveil' : 'Température', text: projet ? 'En degrés, avant de vous lever.' : 'En degrés, prise avec un thermomètre.', placeholder: 'Par exemple 36,6', ok: 'Enregistrer' });
  if (v === null) return false;
  const n = Number(v.replace(',', '.').replace(/[^\d.]/g, ''));
  if (!(n >= 35 && n <= 42)) { showToast('Entrez une température entre 35 et 42 degrés'); return false; }
  addEntries([{ date, kind: 'temperature', label: 'Température', detail: `${n.toFixed(1).replace('.', ',')} °C` }]);
  if (n < FIEVRE) return true;
  if (suivie()) return !(await alerterTemperature(date, n, router));
  showToast('C’est de la fièvre : demandez conseil à un professionnel de santé');
  return true;
}
export const conseilsConception = () => askInfo({ title: 'Avant une grossesse', text: `Prenez rendez-vous dans un centre de santé avant d’arrêter votre contraception ou dès maintenant : l’acide folique se commence avant la grossesse, et certains médicaments ou vaccins sont à vérifier.\n\nLes jours favorables sont des estimations : ils n’assurent pas une grossesse et ne servent pas de contraception.\n\nSans grossesse après un an d’essais (six mois à partir de 35 ans), demandez un avis, avec votre partenaire.\n\n${EXEMPLE}` });
