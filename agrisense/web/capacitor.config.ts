import type { CapacitorConfig } from '@capacitor/cli';

const isDev = process.env.CAP_DEV === 'true';

const config: CapacitorConfig = {
  appId: 'com.agrisense.app',
  appName: 'CropDet',
  webDir: 'dist',
  server: {
    cleartext: isDev,
    ...(isDev ? { url: 'http://localhost:4184' } : {}),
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
