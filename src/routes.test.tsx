import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import App from './App';
import { ROUTES } from './data/routes';
import { SCREENS, TITLES } from './screens';

afterEach(() => cleanup());

describe('routes', () => {
  test('tous les écrans des maquettes sont chargés', () => {
    expect(Object.keys(SCREENS).length).toBeGreaterThanOrEqual(55);
  });

  const routes = [...new Set(Object.values(ROUTES))].filter((r) => r !== '/splash');
  test.each(routes)('la route %s affiche son écran', async (path) => {
    window.history.pushState({}, '', path);
    const { container } = render(<App />);
    await waitFor(() => expect(container.querySelector('.kiva-screen')).toBeTruthy(), { timeout: 4000 });
    expect(container.querySelector('.kiva-screen')!.textContent!.length).toBeGreaterThan(5);
  });

  test('/demo liste les écrans', async () => {
    window.history.pushState({}, '', '/demo');
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Démo : tous les écrans/)).toBeTruthy());
    expect(Object.keys(TITLES).length).toBeGreaterThan(50);
  });
});
