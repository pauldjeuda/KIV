import { render, screen } from '@testing-library/react';
import App from './App';

test('affiche Kiva', () => {
  render(<App />);
  expect(screen.getByText('Kiva')).toBeTruthy();
});
