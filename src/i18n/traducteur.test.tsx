import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const racines: { unmount: () => void }[] = [];
afterEach(async () => { await act(async () => { racines.splice(0).forEach((r) => r.unmount()); }); localStorage.clear(); document.body.innerHTML = ''; vi.resetModules(); });

async function monter(lang: 'fr' | 'en') {
  localStorage.setItem('kiva.lang', lang); vi.resetModules();
  const { default: Traducteur } = await import('./Traducteur');
  const { txt } = await import('../behaviors/dom');
  const host = document.createElement('div'); document.body.appendChild(host);
  const racine = createRoot(host); racines.push(racine); await act(async () => { racine.render(<Traducteur />); });
  return { txt };
}
const pause = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });

describe('Traducteur', () => {
  it('en anglais : traduit les textes présents et ceux ajoutés plus tard, txt() redonne le français', async () => {
    const { txt } = await monter('en');
    const b = document.createElement('button'); b.innerHTML = '<span>Enregistrer</span>'; document.body.appendChild(b);
    const i = document.createElement('input'); i.setAttribute('placeholder', 'Rechercher un sujet'); document.body.appendChild(i);
    await pause();
    expect(b.textContent).toBe('Save');
    expect(i.getAttribute('placeholder')).toBe('Search for a topic');
    expect(txt(b)).toBe('Enregistrer');
    // le texte change après coup (comme un comportement d'écran) : traduit à nouveau
    b.querySelector('span')!.textContent = 'Quitter'; await pause();
    expect(b.textContent).toBe('Leave'); expect(txt(b)).toBe('Quitter');
  });
  it('en français : rien ne change', async () => {
    const { txt } = await monter('fr');
    const b = document.createElement('button'); b.textContent = 'Enregistrer'; document.body.appendChild(b);
    await pause();
    expect(b.textContent).toBe('Enregistrer'); expect(txt(b)).toBe('Enregistrer');
  });
  it('les libellés d’accessibilité restent en français (les comportements les cherchent)', async () => {
    await monter('en');
    const b = document.createElement('button'); b.setAttribute('aria-label', 'Fermer'); b.textContent = 'Fermer'; document.body.appendChild(b);
    await pause();
    expect(b.getAttribute('aria-label')).toBe('Fermer');
  });
});
