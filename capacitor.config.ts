import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cm.kiva.app',
  appName: 'Kiva',
  webDir: 'dist',
  android: { backgroundColor: '#FEFAEF' },
  plugins: {
    SplashScreen: { launchShowDuration: 0, backgroundColor: '#EA6122' },
    CapacitorSQLite: { androidIsEncryption: true },
  },
};
export default config;
