import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from '@expo-google-fonts/figtree';
import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import Head from 'expo-router/head';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';

import { refresh } from '../src/api/endpoints/auth';
import { persister, queryClient, PERSIST_MAX_AGE } from '../src/lib/query';
import { getRefreshToken, setRefreshToken } from '../src/lib/secure';
import { useSession } from '../src/lib/session';
import { fonts } from '../src/theme/tokens';
import { useTheme } from '../src/theme/useTheme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RouteGuard({ children }: { children: React.ReactNode }) {
  const status = useSession((s) => s.status);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (status === 'booting') return;
    const inAuthGroup = segments[0] === '(auth)';
    if (status === 'signedOut' && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (status === 'signedIn' && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [status, segments, router]);

  return <>{children}</>;
}

function Boot({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  // Font dimuat sebelum layar pertama tampil. Bila gagal, aplikasi tetap
  // berjalan dengan font sistem (fontError) daripada menahan layar kosong.
  const [fontsLoaded, fontError] = useFonts({
    YoungSerif_400Regular,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });
  const setSignedIn = useSession((s) => s.setSignedIn);
  const setSignedOut = useSession((s) => s.setSignedOut);

  useEffect(() => {
    (async () => {
      const token = await getRefreshToken();
      if (!token) {
        setSignedOut();
      } else {
        try {
          const pair = await refresh(token);
          if (pair.refresh_token) await setRefreshToken(pair.refresh_token);
          setSignedIn(pair.access_token, pair.user?.display_name ?? '');
        } catch {
          // Gagal jaringan saat boot: tetap anggap masuk dalam mode offline
          // dengan data tersimpan, supaya pengguna tidak dilempar ke layar
          // login hanya karena koneksi lambat saat membuka aplikasi.
          setSignedIn('', '');
        }
      }
      setReady(true);
      await SplashScreen.hideAsync().catch(() => {});
    })();
  }, [setSignedIn, setSignedOut]);

  if (!ready || (!fontsLoaded && !fontError)) return null;
  return <>{children}</>;
}

export default function RootLayout() {
  const theme = useTheme();
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: PERSIST_MAX_AGE }}
    >
      <Boot>
        <RouteGuard>
          <Head>
            <title>Selaras</title>
            <meta
              name="description"
              content="Pelacak wellbeing dan literasi kesehatan. Pelan-pelan, kenali dirimu."
            />
            <meta name="theme-color" content="#1E5B46" />
            <link rel="icon" type="image/png" href="/favicon.png" />
            <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          </Head>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.background },
              headerStyle: { backgroundColor: theme.background },
              headerShadowVisible: false,
              headerTintColor: theme.primary,
              headerTitleStyle: { fontFamily: fonts.serif, fontSize: 20, color: theme.ink },
              headerBackButtonDisplayMode: 'minimal',
              animation: 'slide_from_right',
            }}
          />
        </RouteGuard>
      </Boot>
    </PersistQueryClientProvider>
  );
}
