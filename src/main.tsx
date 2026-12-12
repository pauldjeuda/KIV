import { createRoot } from 'react-dom/client';
import App from './App';
import { loadState, subscribe } from './data/store';
import { syncNotifications } from './data/notifs';
import { startClock } from './data/clock';

void loadState().then(() => {
  startClock();
  let t: number | undefined;
  const later = () => { window.clearTimeout(t); t = window.setTimeout(() => void syncNotifications(), 1500); };
  subscribe(later); later();
  createRoot(document.getElementById('root')!).render(<App />);
});
