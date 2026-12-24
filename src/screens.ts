import type { ComponentType } from 'react';

type Mod = { default: ComponentType; meta: { name: string; title: string; hadTabBar: boolean } };
const mods = import.meta.glob<Mod>(['./pages/**/*.tsx', '!./pages/Demo.tsx'], { eager: true });

/** Tous les écrans générés depuis les maquettes, par nom de maquette. */
export const SCREENS: Record<string, ComponentType> = {};
export const TITLES: Record<string, string> = {};
for (const [path, m] of Object.entries(mods)) {
  const name = path.split('/').pop()!.replace('.tsx', '');
  if (m.default && m.meta) { SCREENS[name] = m.default; TITLES[name] = m.meta.title; }
}
