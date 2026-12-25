import { existsSync, readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

// iPhone : Firebase fait fermer l'application au démarrage s'il n'a pas son fichier de réglages.
// Tant que ce fichier n'est pas dans le projet, les modules Firebase ne sont pas inclus (docs/IPHONE.md).
const firebaseIos = existsSync('ios/App/App/GoogleService-Info.plist');
const modules = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies as Record<string, string>);

// Notifications Firebase : pas sur iPhone tant qu'il n'y a pas de compte développeur Apple payant (docs/NOTIFICATIONS.md).
const PUSH = '@capacitor-firebase/messaging';

// Avec les comptes : seulement le module de Google. Le module de Facebook, inclus d'office sinon, n'a rien à faire dans une application de santé.
const spm = firebaseIos ? { experimental: { ios: { spm: { swiftToolsVersion: '6.1', packageTraits: { '@capacitor-firebase/authentication': ['Google'] } } } } } : {};

const config: CapacitorConfig = {
  appId: 'cm.kiva.app',
  appName: 'Kiva',
  webDir: 'dist',
  ...spm,
  android: { backgroundColor: '#FEFAEF', zoomEnabled: true },
  ios: { backgroundColor: '#FEFAEF', zoomEnabled: true, includePlugins: modules.filter((m) => m !== PUSH && (firebaseIos || !m.startsWith('@capacitor-firebase/'))) },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_rappel', iconColor: '#EA6122' },
    SplashScreen: { launchShowDuration: 0, backgroundColor: '#EA6122' },
    CapacitorSQLite: { androidIsEncryption: true, iosIsEncryption: true, iosKeychainPrefix: 'cm.kiva.app', iosDatabaseLocation: 'Library/CapacitorDatabase' },
    // Connexion native : Google et e-mail seulement. Aucune donnée de santé n'est envoyée.
    FirebaseAuthentication: { providers: ['google.com'], skipNativeAuth: false },
  },
};
export default config;
