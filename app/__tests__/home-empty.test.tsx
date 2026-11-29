// Strategi untuk semua layar yang memakai useQuery: useQuery di-mock langsung
// (bukan render lewat QueryClientProvider sungguhan), karena kombinasi
// QueryClientProvider+useQuery sungguhan dengan render() async RTL v14 di
// RN 0.88/React 19.3 bisa saling mengunci permanen (dibuktikan lewat repro
// minimal, dihentikan paksa setelah tidak selesai). QueryBoundary sendiri
// sudah diuji terpisah dengan objek tiruan mirip hasil useQuery, jadi
// mem-mock useQuery di sini tetap menguji logika nyata layar (query key,
// pemetaan data ke tampilan) tanpa bergantung pada mesin TanStack Query.
import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import HomeScreen from '../app/(tabs)/index';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn() }));
jest.mock('../src/api/endpoints/wellbeing', () => ({
  getTrend: jest.fn(),
  listCheckins: jest.fn(),
  getRecommendations: jest.fn(),
}));

const mockUseQuery = useQuery as jest.Mock;

function queryResult(data: unknown) {
  return { isPending: false, isError: false, data, error: null, refetch: jest.fn() };
}

it('HomeScreen menampilkan ajakan check-in pertama saat belum ada riwayat', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'wellbeing') {
      return queryResult({
        days: [],
        averages: { mood: null, energy: null, sleep: null, stress: null },
        streak: 0,
        flags: [],
      });
    }
    if (queryKey[0] === 'checkins') return queryResult({ items: [] });
    return queryResult({ items: [] });
  });

  const { findByText } = await render(<HomeScreen />);
  await findByText('Belum ada check-in');
  await findByText('Catat yang pertama');
});
