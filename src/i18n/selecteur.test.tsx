import { render, waitFor, cleanup } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import App from '../App';
import { setState } from '../data/store';

afterEach(() => cleanup());

test('le bouton de langue est sur le premier écran et dans « Moi », pas ailleurs', async () => {
  setState({ onboarded: true });
  window.history.pushState({}, '', '/bienvenue'); render(<App />);
  await waitFor(() => expect(document.querySelector('[data-langue]')?.textContent).toMatch(/^Français/));
  cleanup(); window.history.pushState({}, '', '/tabs/moi'); render(<App />);
  await waitFor(() => expect(document.querySelector('[data-langue]')).toBeTruthy());
  cleanup(); window.history.pushState({}, '', '/tabs/accueil'); render(<App />);
  await waitFor(() => expect(document.body.textContent).toContain('Accueil'));
  expect(document.querySelector('[data-langue]')).toBeNull();
});
