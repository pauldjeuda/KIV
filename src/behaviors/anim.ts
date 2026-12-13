import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { Behavior } from './dom';

const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Ouverture : le logo monte et apparaît en 0,8 s, une fois. */
export const Splash: Behavior = (root) => {
  const svg = root.querySelector('svg');
  if (!svg || reduce() || typeof svg.animate !== 'function') return;
  const ns = 'http://www.w3.org/2000/svg';
  const kids = [...svg.children].filter((c) => (c.getAttribute('transform') ?? '').startsWith('translate(6,290)') || c.localName === 'text');
  if (!kids.length) return;
  const g = document.createElementNS(ns, 'g');
  kids[0].before(g);
  kids.forEach((k) => g.appendChild(k));
  g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
  g.animate([{ opacity: 0, transform: 'translateY(24px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: 'ease-out', fill: 'backwards' });
};

/** Bébé : flottement lent de 4 s. */
export const Bebe: Behavior = (root) => {
  const img = root.querySelector('img');
  if (img && !reduce()) img.classList.add('kiva-float');
};

/** Saisie réussie : rond puis coche (CSS), plus une vibration légère. */
export const Enregistre: Behavior = () => {
  void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
};
