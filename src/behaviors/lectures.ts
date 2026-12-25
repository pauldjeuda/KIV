// Lectures proposées selon la situation et les saisies (le choix est fait dans src/domain/recos.ts).
import { getContexte } from '../data/store';
import { recommander, type Reco } from '../domain/recos';
import { ARTICLES, type Article } from '../content/articles';
import { voirArticle } from './explorer';
import type { Router } from './dom';
import sommeil from '../assets/Accueil-5.svg';
import repas from '../assets/Accueil-6.svg';
import respirer from '../assets/Accueil-7.svg';
import cycle from '../assets/Vide-1.svg';
import intime from '../assets/Signes-1.svg';
import moral from '../assets/Moral-1.svg';
import enceinte from '../assets/Grossesse22-1.svg';
import suivi from '../assets/Suivi-1.svg';
import valise from '../assets/Naissance-1.svg';
import mere from '../assets/PostAccueil-1.svg';
import douleur from '../assets/Symptomes-1.svg';
import ventreRond from '../assets/Semaine-1.svg';
import assise from '../assets/Soutien-1.svg';
import tisane from '../assets/Analyses-1.svg';
import { dessinEnfant } from '../illustrations/enfant';
import { enUrl } from '../illustrations/bebe';

const [petit, debout] = [8, 15].map((m) => enUrl(dessinEnfant(m)!));

export type Lecture = Reco & { article: Article; image: string };
const PROPRE: Record<string, string> = { sommeil, respiration: respirer, moral, valise, 'plan-naissance': valise, cpn: suivi, 'suivi-grossesse': suivi, 'tension-grossesse': suivi, 'depistages-grossesse': suivi, 'regles-douleurs': douleur, spm: douleur, 'perte-grossesse': moral, diversification: repas, 'repas-enfant': repas, 'plantes-remedes': repas, mouvements: ventreRond, 'jambes-lourdes': assise, 'phases-cycle': tisane, 'sommeil-enfant': sommeil, 'vaccins-bebe': petit, eveil: debout };
/** Illustrations des maquettes, choisies selon le sujet. */
export const imageDe = (a: Article) => PROPRE[a.id] ?? { Cycle: cycle, Grossesse: enceinte, Nutrition: repas, 'Bien-être': respirer, Bébé: mere, 'Santé intime': intime }[a.cat];
export function lectures(n: number): Lecture[] {
  return recommander(getContexte(), 99).flatMap((r) => { const article = ARTICLES.find((a) => a.id === r.id); return article ? [{ ...r, article, image: imageDe(article) }] : []; }).slice(0, n);
}

const span = (t: string, css: string) => { const s = document.createElement('span'); s.textContent = t; s.style.cssText = css; return s; };
/** Bloc « Pour vous » : un titre et quelques lignes, avec la raison de chaque proposition. */
export function blocLectures(router: Router, n = 3): { el: HTMLElement; render: () => void } {
  const el = document.createElement('section'); el.dataset.nv = '1'; el.dataset.lectures = '1';
  el.style.cssText = 'display:flex;flex-direction:column;gap:10px;flex-shrink:0';
  const render = () => {
    const h = document.createElement('h2'); h.textContent = 'Pour vous aujourd’hui'; h.style.cssText = "margin:6px 0 0;font-family:'Baloo 2',sans-serif;font-weight:800;font-size:20px;line-height:1.2";
    el.replaceChildren(h, ...lectures(n).map((l) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.nv = '1'; b.dataset.article = l.id;
      b.style.cssText = 'display:flex;align-items:center;gap:14px;padding:10px;border:0;border-radius:26px;background:#FFFFFF;color:#121F49;font-family:inherit;text-align:left;cursor:pointer';
      const v = document.createElement('span'); v.style.cssText = 'width:64px;height:64px;border-radius:20px;overflow:hidden;background:#FFEBC7;flex-shrink:0;display:block';
      const i = document.createElement('img'); i.src = l.image; i.alt = ''; i.draggable = false; i.style.cssText = 'display:block;width:64px;height:64px;object-fit:contain'; v.appendChild(i);
      const t = document.createElement('span'); t.style.cssText = 'flex:1;display:flex;flex-direction:column;gap:3px';
      t.append(span(l.article.titre, 'font-size:15px;font-weight:800;line-height:1.3'), span(l.raison, 'font-size:12px;line-height:1.35;color:#365766'));
      b.append(v, t); b.onclick = () => voirArticle(router, l.id);
      return b;
    }));
  };
  render();
  return { el, render };
}
