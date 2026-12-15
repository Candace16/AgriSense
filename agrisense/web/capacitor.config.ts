import type { CapacitorConfig } from '@capacitor/cli';

const isDev = process.env.CAP_DEV === 'true';

const config: CapacitorConfig = {
  appId: 'com.agrisense.app',
  appName: 'AgriSense',
  webDir: 'dist',
  server: {
    cleartext: isDev,
  },
  ...(isDev
    ? {
        android: {
          allowMixedContent: true,
        },
      }
    : {}),
};

export default config;
