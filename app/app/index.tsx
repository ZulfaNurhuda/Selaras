import { Redirect } from 'expo-router';

import { useSession } from '../src/lib/session';

// Titik masuk "/": mengarahkan ke tab utama atau layar login begitu status
// sesi diketahui. Selama booting, RootLayout menahan splash screen sehingga
// layar kosong di sini tidak pernah terlihat pengguna.
export default function Index() {
  const status = useSession((s) => s.status);
  if (status === 'signedIn') return <Redirect href="/(tabs)" />;
  return <Redirect href="/(auth)/login" />;
}
