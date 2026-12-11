import { render } from '@testing-library/react-native';

import ExploreScreen from '../app/(tabs)/explore/index';

// FlashList adalah modul ESM-only yang gagal di-require oleh Jest (CJS).
// FlatList memakai API props yang sama (data/renderItem/keyExtractor) sehingga
// perilaku yang diuji tetap sama.
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@shopify/flash-list', () => ({ FlashList: require('react-native').FlatList }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(({ queryKey }: { queryKey: unknown[] }) => ({
    isPending: queryKey[0] !== 'regions',
    isError: false,
    data:
      queryKey[0] === 'regions'
        ? { data: { items: [{ name: 'Jawa Barat', count: 10 }] } }
        : undefined,
    error: null,
    refetch: jest.fn(),
  })),
  useQueryClient: () => ({ setQueryData: jest.fn(), invalidateQueries: jest.fn() }),
}));
jest.mock('../src/api/endpoints/explore', () => ({
  listNearbyDestinations: jest.fn(),
  addBookmark: jest.fn(),
  deleteBookmark: jest.fn(),
}));
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'denied' })),
}));

it('ExploreScreen menampilkan pemilih provinsi saat izin lokasi ditolak', async () => {
  const { findByText } = await render(<ExploreScreen />);
  await findByText('Izin lokasi ditolak. Pilih provinsi di atas.');
  await findByText('Jawa Barat');
});
