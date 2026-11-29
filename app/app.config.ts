import type { ExpoConfig } from 'expo/config';

// Akar host IL saja, TANPA "/api/v1": lihat catatan di src/api/client.ts.
const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8090';

export default (): ExpoConfig => ({
  name: 'Selaras',
  slug: 'selaras',
  scheme: 'selaras',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'id.stei.selaras',
  },
  android: {
    package: 'id.stei.selaras',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-foreground.png',
      backgroundColor: '#1E5B46',
    },
  },
  web: {
    favicon: './assets/favicon.png',
    name: 'Selaras',
    shortName: 'Selaras',
    lang: 'id',
    description: 'Pelacak wellbeing dan literasi kesehatan. Pelan-pelan, kenali dirimu.',
    themeColor: '#1E5B46',
    backgroundColor: '#EEF3EA',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-image',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 180,
        backgroundColor: '#EEF3EA',
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission: 'Selaras memakai lokasimu untuk menampilkan tempat terdekat.',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          buildArchs: ['arm64-v8a', 'x86_64'],
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: { apiUrl },
});
