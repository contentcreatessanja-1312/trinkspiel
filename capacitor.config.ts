import type { CapacitorConfig } from '@capacitor/cli';

// Hinweis: appId ist die dauerhafte Kennung in den Stores und lässt sich nach der Veröffentlichung nicht mehr ändern.
// Vor dem ersten Hochladen auf eine eigene Kennung ändern (z. B. de.deinname.partytime).
const config: CapacitorConfig = {
  appId: 'app.partytime.spiele',
  appName: 'PartyTime',
  webDir: 'dist',
  backgroundColor: '#0b0b14',
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 800, backgroundColor: '#0b0b14' },
  },
};

export default config;
