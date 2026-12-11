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

it('ExploreScreen menampilkan daftar destinasi terdekat', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({
      data: {
        items: [
          { ref: 'r1', name: 'Kawah Putih', region: 'Bandung', distance_km: 12.3, starred: false },
        ],
      },
      meta: { partial: false, unavailable: [], stale: false },
    }),
  );

  const { findByText, findByLabelText } = await render(<ExploreScreen />);
  await findByText('Kawah Putih');
  await findByLabelText('Kawah Putih, Bandung, 12.3 km');
});
