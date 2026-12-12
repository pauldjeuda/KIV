import { createAnimation } from '@ionic/react';

const EASE = 'cubic-bezier(.32,.72,0,1)';

/** Glissement latéral entre pages, montée pour les feuilles, rien entre onglets. */
export function kivaAnimation(_: HTMLElement, opts: any) {
  const enter: HTMLElement = opts.enteringEl;
  const leave: HTMLElement | undefined = opts.leavingEl;
  const dir: string = opts.direction;
  const root = createAnimation().duration(opts.duration ?? 300).easing(EASE).fill('both');
  const enterA = createAnimation().addElement(enter).beforeRemoveClass('ion-page-invisible');
  root.addAnimation(enterA);
  if (!leave || opts.duration === 0) return root.duration(0);
  const leaveA = createAnimation().addElement(leave);
  const sheetIn = enter.classList.contains('kiva-sheet');
  const sheetOut = leave.classList.contains('kiva-sheet');
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { enterA.fromTo('opacity', 0, 1); return root.duration(120); }
  if (dir === 'forward') {
    if (sheetIn) {
      enterA.beforeStyles({ 'z-index': '101' }).fromTo('transform', 'translateY(100%)', 'translateY(0)');
      leaveA.fromTo('opacity', 1, 0.92);
    } else {
      enterA.beforeStyles({ 'z-index': '101' }).fromTo('transform', 'translateX(100%)', 'translateX(0)');
      leaveA.fromTo('transform', 'translateX(0)', 'translateX(-20%)').fromTo('opacity', 1, 0.7);
    }
  } else if (dir === 'back') {
    if (sheetOut) {
      leaveA.beforeStyles({ 'z-index': '101' }).fromTo('transform', 'translateY(0)', 'translateY(100%)');
      enterA.fromTo('opacity', 0.92, 1);
    } else {
      leaveA.beforeStyles({ 'z-index': '101' }).fromTo('transform', 'translateX(0)', 'translateX(100%)');
      enterA.fromTo('transform', 'translateX(-20%)', 'translateX(0)').fromTo('opacity', 0.7, 1);
    }
  } else {
    enterA.fromTo('opacity', 0, 1);
    root.duration(160);
  }
  root.addAnimation(leaveA);
  return root;
}
