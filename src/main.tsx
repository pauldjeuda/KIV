import { createRoot } from 'react-dom/client';
import App from './App';
import BaseIllisible from './components/BaseIllisible';
import { getState, loadState, setState, subscribe } from './data/store';
import { compteActuel } from './data/auth';
import { nettoyer } from './data/installation';
import { reprendreNouvelles } from './data/nouvelles';
import { syncNotifications } from './data/notifs';
import { startClock } from './data/clock';
import { masquerEcran } from './data/application';
import { ecouterErreurs } from './data/erreurs';

const root = createRoot(document.getElementById('root')!);

function demarrer() {
  void nettoyer(); // supprime un APK de mise à jour resté dans le cache
  startClock();
  let t: number | undefined;
  const later = () => { window.clearTimeout(t); t = window.setTimeout(() => void syncNotifications(), 1500); };
  subscribe(later); later();
  void reprendreNouvelles();
  subscribe(() => masquerEcran(getState().code)); masquerEcran(getState().code);
  ecouterErreurs();
  // si le compte a été fermé depuis ailleurs, on l'oublie ici (sans réseau, rien ne change)
  if (getState().compte) void compteActuel().then((r) => { const actuel = getState().compte; if (!r.ok || !actuel) return; const v = r.valeur; setState({ compte: v ? { ...actuel, uid: v.uid, email: v.email || actuel.email, nom: v.nom || actuel.nom, google: v.google || actuel.google, photo: v.photo ?? actuel.photo } : null }); });
  root.render(<App />);
}

/** Base illisible : on ne démarre pas « vide ». L'écran dit que les données existent encore et permet de réessayer. */
async function ouvrir() {
  if (await loadState()) demarrer(); else root.render(<BaseIllisible reessayer={ouvrir} />);
}
void ouvrir();
