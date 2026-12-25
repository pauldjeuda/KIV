// La santé de la mère : poids, tension, mouvements, contacts conseillés, doses préventives, maternité. TEXTES D'EXEMPLE, NON VALIDÉS.
import { getPregnancy, getState, setState, subscribe, type Rdv } from '../data/store';
import { iso, today, MOIS, parse } from '../data/dates';
import { askChoice, askDate, askText } from '../components/prompt';
import { showToast } from '../components/toast';
import { askNotificationPermission, syncNotifications } from '../data/notifs';
import { KEYS } from '../domain/reminders';
import { fmtKg, lireNombre } from '../domain/carnet';
import { lireTension } from '../domain/alertes';
import { contactsConseilles, etatTpi } from '../domain/soins';
import { MOUVEMENTS_DES, TPI_DES } from '../domain/seuils';
import { alerterTension, suivie } from './alertes';
import { voirArticle } from './explorer';
import { carte, type Router } from './dom';

const EXEMPLE = 'Texte d’exemple, non validé par un professionnel de santé.';
export const fmtDate = (d: string) => { const x = parse(d); return `${x.getDate()} ${MOIS[x.getMonth()]}`; };
type Bouton = [string, () => void];

/** Un rendez-vous vient d'être noté : on propose le rappel une seule fois, sans l'imposer. */
export async function proposerRappel() {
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
  const c = await askChoice({ title: 'À voir maintenant', text: `Un bébé qui bouge moins que d’habitude doit être contrôlé sans attendre, de jour comme de nuit. Allez à la maternité maintenant. Si vous ne pouvez pas vous déplacer, appelez le 118.\n\n${EXEMPLE}`, choices: ['Appeler le 118', 'Voir les signes à surveiller', 'J’ai compris'] });
  if (c === 'Appeler le 118') window.location.href = 'tel:118';
  if (c === 'Voir les signes à surveiller') router.push('/aide/signes', 'forward');
}

/** Poids et tension : pendant la grossesse, et dans les 8 semaines qui suivent. Après la naissance, la tension peut encore monter. */
export function carteSante(router: Router): HTMLElement {
  const st = getState();
  const dernier = (k: 'kg' | 'sys') => [...st.mesuresMere].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).filter((m) => m[k] !== null).at(-1);
  const kg = dernier('kg'), ta = dernier('sys');
  const lignes = [kg ? `Poids : ${fmtKg(kg.kg!)} le ${fmtDate(kg.date)}` : 'Poids : pas encore noté', ta ? `Tension : ${ta.sys}/${ta.dia} le ${fmtDate(ta.date)}` : 'Tension : pas encore notée'];
  if (!st.lmp) lignes.push('La tension peut encore monter dans les semaines qui suivent. Faites-la contrôler.');
  return carte({ bg: '#D6EBFC', titre: 'Votre santé', texte: lignes.join('\n'), boutons: [['Noter mon poids', () => { void noterPoids(); }], ['Noter ma tension', () => { void noterTension(router); }], ...(st.mesuresMere.length ? [['Voir tout', () => { void voirMesures(); }] as Bouton] : [])] });
}

async function ajouterContact(semaine: number, date: string) {
  const d = await askDate({ title: 'Date du rendez-vous', text: `Contact conseillé vers la semaine ${semaine}. Mettez la date donnée par votre centre de santé.`, initial: date, min: iso(today()), ok: 'Enregistrer' });
  if (d === null || d === 'alt') return;
  const r: Rdv = { id: Date.now(), titre: `Consultation, semaine ${semaine}`, date: d.value, fait: false };
  setState({ rdv: [...getState().rdv, r] });
  await proposerRappel();
}
async function noterSoin(type: 'tpi' | 'vat') {
  const d = await askDate({ title: type === 'tpi' ? 'Date de la dose contre le paludisme' : 'Date du vaccin contre le tétanos', text: 'Le jour où vous l’avez reçue au centre de santé.', max: iso(today()), initial: iso(today()), ok: 'Enregistrer' });
  if (d === null || d === 'alt') return;
  if (getState().soinsMere.some((s) => s.type === type && s.date === d.value)) { showToast('Déjà noté ce jour-là'); return; }
  setState({ soinsMere: [...getState().soinsMere, { id: Date.now(), date: d.value, type }] });
}
async function voirSoins() {
  const l = [...getState().soinsMere].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const c = await askChoice({ title: 'Doses notées', text: l.map((s) => `${fmtDate(s.date)} : ${s.type === 'tpi' ? 'paludisme' : 'tétanos'}`).join('\n'), choices: ['Fermer', 'Supprimer la dernière'] });
  if (c === 'Supprimer la dernière') setState({ soinsMere: getState().soinsMere.filter((s) => s.id !== l[0].id) });
}
function cartePrevention(router: Router, lmp: string): HTMLElement {
  const st = getState(), t = iso(today()), tpi = etatTpi(lmp, st.soinsMere.filter((s) => s.type === 'tpi').map((s) => s.date), t), vat = st.soinsMere.filter((s) => s.type === 'vat').length;
  const texte = [
    tpi.nombre ? `Paludisme : ${tpi.nombre} ${tpi.nombre > 1 ? 'doses notées' : 'dose notée'}` : 'Paludisme : aucune dose notée',
    tpi.possible ? 'Demandez la prochaine dose à votre prochain rendez-vous.' : `Prochaine dose possible à partir du ${fmtDate(tpi.prochaine)}`,
    vat ? `Tétanos : ${vat} ${vat > 1 ? 'doses notées' : 'dose notée'}` : 'Tétanos : aucune dose notée',
    'Dites au soignant tous les médicaments que vous prenez.',
  ].join('\n');
  return carte({ bg: '#CDD9CE', titre: 'Prévention', texte, boutons: [['Dose paludisme', () => { void noterSoin('tpi'); }], ['Vaccin tétanos', () => { void noterSoin('vat'); }], ...(st.soinsMere.length ? [['Voir tout', () => { void voirSoins(); }] as Bouton] : []), ['En savoir plus', () => voirArticle(router, 'paludisme-grossesse')]] });
}

/** Les cartes en haut de « Mon suivi ». */
export function blocSante(router: Router): { el: HTMLElement; off: () => void } {
  const el = document.createElement('div'); el.dataset.nv = '1'; el.style.cssText = 'display:contents';
  const render = () => {
    const st = getState(), p = getPregnancy(st), t = iso(today());
    if (!p && !suivie()) { el.replaceChildren(); return; }
    const cartes = [carteSante(router)];
    if (p && st.lmp && !p.overdue) {
      const c = contactsConseilles(st.lmp, st.rdv, t)[0];
      if (c) cartes.push(carte({ bg: '#FFEBC7', sur: 'CONSEILLÉ PAR L’OMS', titre: `Prochain contact : vers la semaine ${c.semaine}`, texte: `Autour du ${fmtDate(c.date)}. Votre centre de santé fixe la vraie date.`, boutons: [['Noter ce rendez-vous', () => { void ajouterContact(c.semaine, c.date); }]] }));
      if (p.weeks >= TPI_DES - 4) cartes.push(cartePrevention(router, st.lmp));
      const jour = st.mouvements.find((m) => m.date === t);
      if (p.weeks >= MOUVEMENTS_DES && !st.masquerBebe) cartes.push(carte({ bg: '#FFDAD9', titre: 'Bouge-t-il comme d’habitude aujourd’hui ?', texte: jour ? (jour.etat === 'habituel' ? 'Noté aujourd’hui : comme d’habitude.' : 'Noté aujourd’hui : moins que d’habitude. Il faut consulter maintenant.') : undefined, boutons: [['Comme d’habitude', () => noterMouvements('habituel')], ['Moins, ou pas du tout', () => { noterMouvements('moins'); void alerterMouvements(router); }]] }));
      if (p.weeks >= 24) cartes.push(carte({ bg: '#FFFFFF', titre: 'Des contractions ?', texte: 'Chronométrez-les pour savoir si elles se rapprochent.', boutons: [['Ouvrir le chronomètre', () => router.push('/grossesse/contractions', 'forward')]] }));
    }
    el.replaceChildren(...cartes);
  };
  render(); const un = subscribe(render);
  return { el, off: () => { un(); el.remove(); } };
}
