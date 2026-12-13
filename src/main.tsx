import { createRoot } from 'react-dom/client';
import App from './App';
import { getState, loadState, setState, subscribe } from './data/store';
import { compteActuel } from './data/auth';
import { syncNotifications } from './data/notifs';
import { startClock } from './data/clock';

void loadState().then(() => {
  startClock();
  let t: number | undefined;
  const later = () => { window.clearTimeout(t); t = window.setTimeout(() => void syncNotifications(), 1500); };
  subscribe(later); later();
  // si le compte a été fermé depuis ailleurs, on l'oublie ici (sans réseau, rien ne change)
  if (getState().compte) void compteActuel().then((r) => { if (r.ok && !r.valeur) setState({ compte: null }); });
  createRoot(document.getElementById('root')!).render(<App />);
});
