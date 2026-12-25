import { IonRouterOutlet, IonTabs } from '@ionic/react';
import { Navigate, Route, useLocation } from 'react-router';
import { useEffect } from 'react';
import { SCREENS } from './screens';
import { ROUTES } from './data/routes';
import { getPregnancy, getState } from './data/store';
import { useKiva } from './data/useKiva';
import { kivaAnimation } from './transitions';
import { track } from './components/navStack';
import TabBar from './components/TabBar';
import Demo from './pages/Demo';
import BackButton from './components/BackButton';
import CodeSmsPage from './pages/compte/CodeSmsPage';
import SplashPage from './pages/lancement/SplashPage';

const S = (name: string) => {
  const C = SCREENS[name];
  return <C />;
};

function AccueilTab() {
  useKiva();
  const { mode } = getState();
  if (mode === 'grossesse') { const w = getPregnancy()?.weeks ?? 8; return S(w <= 13 ? 'Grossesse8' : w <= 27 ? 'Grossesse22' : 'Grossesse36'); }
  if (mode === 'naissance') return S('PostAccueil');
  return S('Accueil');
}

function CalendrierTab() {
  const { entries, calendrierOuvert, lmp, naissance } = useKiva();
  // une grossesse ou un enfant suivi remplit déjà le calendrier : semaines, terme, rendez-vous, vaccins
  return S(!entries.length && !calendrierOuvert && !lmp && !naissance ? 'Vide' : 'Calendrier');
}

function DemoScreen() {
  const name = useLocation().pathname.split('/').pop() ?? '';
  return SCREENS[name] ? S(name) : <Navigate to="/demo" replace />;
}

// Routes sans logique propre : l'écran de la maquette tel quel.
const PLAIN = ['Bienvenue', 'Confidentialite', 'Ensemble', 'Objectif', 'Compte', 'Connexion', 'CreerCompte', 'Recuperation', 'PermNotif',
  'Saisie', 'Regles', 'Symptomes', 'Humeur', 'Enregistre', 'Quitter', 'Bebe', 'Semaine', 'Semaines', 'Suivi', 'Naissance',
  'Contractions', 'Politique', 'PostBebe', 'Carnet', 'Moral', 'PostSignes', 'Perte', 'PerteCorps', 'PerteSoutien', 'Aide', 'Centres', 'Signes', 'Proche', 'Soutien',
  'Code', 'HorsLigne', 'Erreur', 'MiseAJour'];

// Galerie des écrans : en développement seulement. IonRouterOutlet n'accepte que des <Route> : jamais `false` ni `null` comme enfant
// (sinon écran blanc, visible seulement dans la version de production).
const ROUTES_DEMO = import.meta.env.DEV ? [<Route key="demo" path="/demo" element={<Demo />} />, <Route key="demo-ecran" path="/demo/:name" element={<DemoScreen />} />] : [];

function Tabs() {
  return (
    <IonTabs>
      <IonRouterOutlet animation={kivaAnimation}>
        <Route path="accueil" element={<AccueilTab />} />
        <Route path="calendrier" element={<CalendrierTab />} />
        <Route path="calendrier/analyses" element={S('Analyses')} />
        <Route path="explorer" element={S('Explorer')} />
        <Route path="explorer/article" element={S('Article')} />
        <Route path="explorer/nutrition" element={S('Nutrition')} />
        <Route path="moi" element={S('Profil')} />
        <Route path="moi/rappels" element={S('Rappels')} />
        <Route path="moi/confidentialite" element={S('Reglages')} />
        <Route path="moi/supprimer" element={S('Supprimer')} />
        <Route path="etat/chargement" element={S('Chargement')} />
        <Route path="etat/vide" element={S('Vide')} />
        <Route path="*" element={<Navigate to="/tabs/accueil" replace />} />
      </IonRouterOutlet>
      <TabBar />
    </IonTabs>
  );
}

export default function AppRoutes() {
  const { pathname } = useLocation();
  useEffect(() => track(pathname), [pathname]);
  return (
    <>
    <BackButton />
    <IonRouterOutlet animation={kivaAnimation}>
      <Route path="/splash" element={<SplashPage />} />
      <Route path="/" element={<Navigate to="/splash" replace />} />
      {[...PLAIN.map((n) => <Route key={n} path={ROUTES[n]} element={S(n)} />), ...ROUTES_DEMO]}
      <Route path="/code-sms" element={<CodeSmsPage />} />
      <Route path="*" element={<Navigate to="/splash" replace />} />
      <Route path="/tabs/*" element={<Tabs />} />
    </IonRouterOutlet>
    </>
  );
}
