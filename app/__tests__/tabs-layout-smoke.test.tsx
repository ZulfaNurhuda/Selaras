import { render } from '@testing-library/react-native';

import TabsLayout from '../app/(tabs)/_layout';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-router', () => {
  function Tabs({ children }: { children: React.ReactNode }) {
    return children;
  }
  Tabs.Screen = function TabsScreen() {
    return null;
  };
  return { Tabs };
});

// Layar ini hanya konfigurasi navigasi deklaratif (judul dan ikon per tab),
// tanpa logika keputusan, jadi cakupannya sengaja dibatasi pada smoke test.
it('TabsLayout merender tanpa error', async () => {
  await render(<TabsLayout />);
});
