// Version installée sur le téléphone : la galerie de démo n'existe pas et les écrans s'affichent
// (une route désactivée avec `condition && <Route>` laissait un écran blanc, invisible en développement).
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
test('hors développement : l’accueil s’affiche, /demo renvoie à l’ouverture', async () => {
  vi.stubEnv('DEV', false); vi.resetModules();
  const { default: App } = await import('./App');
  window.history.pushState({}, '', '/tabs/accueil');
  const a = render(<App />);
  await waitFor(() => expect(a.container.textContent).toContain('notez vos règles')); cleanup();
  window.history.pushState({}, '', '/demo');
  const d = render(<App />);
  await waitFor(() => expect(window.location.pathname).toBe('/splash'));
  expect(d.container.textContent).not.toContain('tous les écrans');
}, 20_000);
