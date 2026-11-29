import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import BookmarksScreen from '../app/explore/bookmarks';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('../src/api/endpoints/explore', () => ({
  listBookmarksWithDestinations: jest.fn(),
  deleteBookmark: jest.fn(),
}));

const mockUseQuery = useQuery as jest.Mock;

it('BookmarksScreen menampilkan nama dan wilayah destinasi, serta placeholder saat destinasi null', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({
      data: {
        items: [
          { id: 'b1', ref: 'kawah-putih', destination: { name: 'Kawah Putih', region: 'Bandung' } },
          { id: 'b2', ref: 'dihapus-123', destination: null },
        ],
      },
    }),
  );

  const { findByText } = await render(<BookmarksScreen />);
  await findByText('Kawah Putih');
  await findByText('Bandung');
  await findByText('Destinasi tidak tersedia');
});
