import { IonApp, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import '@ionic/react/css/core.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/nunito/latin-500.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './theme/kiva.css';
import AppRoutes from './AppRoutes';
import ToastHost from './components/ToastHost';
import WaitHost from './components/WaitHost';
import LockWatcher from './components/LockWatcher';
import RaccourciWatcher from './components/RaccourciWatcher';
import ReseauWatcher from './components/ReseauWatcher';
import EcritureHost from './components/EcritureHost';
import PromptHost from './components/PromptHost';
import Traducteur from './i18n/Traducteur';
import SelecteurLangue from './i18n/SelecteurLangue';

setupIonicReact({ mode: 'md', animated: true, hardwareBackButton: false });

export default function App() {
  return (
    <IonApp>
      <IonReactRouter>
        <AppRoutes />
        <LockWatcher />
        <RaccourciWatcher />
        <ReseauWatcher />
        <SelecteurLangue />
      </IonReactRouter>
      <ToastHost />
      <EcritureHost />
      <WaitHost />
      <PromptHost />
      <Traducteur />
    </IonApp>
  );
}
