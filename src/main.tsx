import { createRoot } from 'react-dom/client';
import App from './App';
import { getState, loadState, setState, subscribe } from './data/store';
import { compteActuel } from './data/auth';
import { nettoyer } from './data/installation';
import { syncNotifications } from './data/notifs';
import { startClock } from './data/clock';

void loadState().then(() => {
  void nettoyer(); // supprime un APK de mise à jour resté dans le cache
  startClock();
  let t: number | undefined;
  const later = () => { window.clearTimeout(t); t = window.setTimeout(() => void syncNotifications(), 1500); };
  subscribe(later); later();
  // si le compte a été fermé depuis ailleurs, on l'oublie ici (sans réseau, rien ne change)
  if (getState().compte) void compteActuel().then((r) => { const actuel = getState().compte; if (!r.ok || !actuel) return; const v = r.valeur; setState({ compte: v ? { ...actuel, uid: v.uid, email: v.email || actuel.email, nom: v.nom || actuel.nom, google: v.google || actuel.google, photo: v.photo ?? actuel.photo } : null }); });
  createRoot(document.getElementById('root')!).render(<App />);
});
