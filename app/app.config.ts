import type { ExpoConfig } from 'expo/config';

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8090';

export default (): ExpoConfig => ({
  name: 'Selaras',
  slug: 'selaras',
  owner: 'myhayoyooteam',
  scheme: 'selaras',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'online.hayoyoo.selaras-staging',
  },
  android: {
    package: 'online.hayoyoo.selaras_staging',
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
        dark: { image: './assets/splash-icon-dark.png', backgroundColor: '#0E1A15' },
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
  extra: { eas: { projectId: '436a3bfe-59c7-480e-af4a-0853be597951' }, apiUrl },
});
