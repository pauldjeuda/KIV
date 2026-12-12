import { getState, setState, subscribe } from '../data/store';
import { getPosition } from '../data/position';
import { normalizePhone, buildMessage, smsUrl } from '../domain/sms';
import { askText } from '../components/prompt';
import { showToast } from '../components/toast';
import { all, byText, intercept, txt, type Behavior } from './dom';

/** Prévenir un proche : contacts à vous, message choisi, position et grossesse seulement si cochés. */
export const Proche: Behavior = (root) => {
  const cards = all(root, 'a').filter((a) => a.querySelectorAll('span span').length >= 2);
  const tpl = cards[0].cloneNode(true) as HTMLElement;
  const addCard = cards.find((c) => /^Ajouter un contact/.test(txt(c)))!;
  cards.filter((c) => c !== addCard).forEach((c) => c.remove());
  const list = document.createElement('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:10px';
  addCard.before(list);
  const ta = root.querySelector('textarea')!;
  const [pos, preg] = all(root, 'label input[type=checkbox]') as HTMLInputElement[];
  pos.checked = false; preg.checked = false;
  const send = byText(root, 'a', /^Envoyer par SMS/)[0];
  let sel: number | null = null;
  const offs: (() => void)[] = [];

  const render = () => {
    const cs = getState().contacts;
    if (sel === null || !cs.some((c) => c.id === sel)) sel = cs[0]?.id ?? null;
    list.innerHTML = '';
    if (!cs.length) { const p = document.createElement('p'); p.style.cssText = 'margin:0;font-size:14px;line-height:1.5'; p.textContent = 'Aucun contact pour l’instant : ajoutez une personne de confiance.'; list.appendChild(p); }
    cs.forEach((c) => {
      const r = tpl.cloneNode(true) as HTMLElement; r.removeAttribute('href'); r.style.cursor = 'pointer';
      const [t, d] = r.querySelectorAll('span span') as unknown as HTMLElement[];
      t.textContent = c.nom; d.textContent = `${c.tel}${c.id === sel ? ' · choisie pour le message' : ''}`;
      if (c.id === sel) r.style.outline = '2px solid #121F49';
      r.querySelectorAll(':scope > svg').forEach((x) => x.remove());
      r.onclick = () => { sel = c.id; render(); };
      const del = document.createElement('button'); del.type = 'button'; del.textContent = 'Supprimer'; del.dataset.nv = '1';
      del.style.cssText = 'border:0;background:#FFFFFF;border-radius:14px;min-height:44px;padding:0 12px;font-weight:800;font-size:13px;color:#121F49;margin-left:auto';
      del.onclick = (e) => { e.stopPropagation(); setState({ contacts: getState().contacts.filter((x) => x.id !== c.id) }); };
      r.appendChild(del); list.appendChild(r);
    });
  };
  render(); offs.push(subscribe(render));

  offs.push(intercept(addCard, async () => {
    const nom = await askText({ title: 'Nom du contact', placeholder: 'Maman, sœur, amie…', ok: 'Continuer' });
    if (nom === null) return; if (!nom) { showToast('Écrivez un nom'); return; }
    const tel = await askText({ title: `Numéro de ${nom}`, placeholder: 'Par exemple 6 12 34 56 78', ok: 'Enregistrer' });
    if (tel === null) return;
    const n = normalizePhone(tel);
    if (!n) { showToast('Ce numéro ne semble pas correct'); return; }
    setState({ contacts: [...getState().contacts, { id: Date.now(), nom: nom.slice(0, 40), tel: n }] });
  }));

  if (send) offs.push(intercept(send, async () => {
    const c = getState().contacts.find((x) => x.id === sel);
    if (!c) { showToast('Ajoutez d’abord un contact'); return; }
    if (!ta.value.trim()) { showToast('Écrivez un message'); return; }
    let position = null;
    if (pos.checked) { position = await getPosition(); if (!position) showToast('Position indisponible : le message part sans elle'); }
    window.location.href = smsUrl(c.tel, buildMessage(ta.value, { enceinte: preg.checked, position }));
  }));
  return () => offs.forEach((f) => f());
};
