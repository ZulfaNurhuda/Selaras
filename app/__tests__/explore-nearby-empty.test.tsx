import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import ExploreScreen from '../app/(tabs)/explore/index';
import { queryResult } from './testUtils';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@shopify/flash-list', () => ({ FlashList: require('react-native').FlatList }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ setQueryData: jest.fn(), invalidateQueries: jest.fn() }),
}));
jest.mock('../src/api/endpoints/explore', () => ({
  listNearbyDestinations: jest.fn(),
  addBookmark: jest.fn(),
  deleteBookmark: jest.fn(),
}));
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(() =>
    Promise.resolve({ coords: { latitude: -6.9, longitude: 107.6 } }),
  ),
}));

const mockUseQuery = useQuery as jest.Mock;

it('ExploreScreen menampilkan pesan kosong saat tidak ada destinasi di sekitar', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({ data: { items: [] }, meta: { partial: false, unavailable: [], stale: false } }),
  );

  const { findByText } = await render(<ExploreScreen />);
  await findByText('Belum ada destinasi di sekitar sini');
});
