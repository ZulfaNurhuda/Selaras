import { useQuery } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';

import { addBookmark } from '../src/api/endpoints/explore';
import ExploreScreen from '../app/(tabs)/explore/index';
import { queryResult } from './testUtils';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@shopify/flash-list', () => ({ FlashList: require('react-native').FlatList }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const mockSetQueryData = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ setQueryData: mockSetQueryData, invalidateQueries: jest.fn() }),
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
const mockAddBookmark = addBookmark as jest.MockedFunction<typeof addBookmark>;

it('ExploreScreen memperbarui cache secara optimistis lalu memanggil addBookmark saat bintang ditekan', async () => {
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
  mockAddBookmark.mockResolvedValueOnce({} as never);

  const { findByLabelText } = await render(<ExploreScreen />);
  const starButton = await findByLabelText('Beri bintang Kawah Putih');
  fireEvent.press(starButton);

  expect(mockSetQueryData).toHaveBeenCalled();
  expect(mockAddBookmark).toHaveBeenCalledWith('r1');
});
