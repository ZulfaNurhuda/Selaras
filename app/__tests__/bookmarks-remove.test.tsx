import { useQuery } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { deleteBookmark } from '../src/api/endpoints/explore';
import BookmarksScreen from '../app/explore/bookmarks';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn() }),
}));
const mockInvalidate = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
jest.mock('../src/api/endpoints/explore', () => ({
  listBookmarksWithDestinations: jest.fn(),
  deleteBookmark: jest.fn(),
}));

const mockUseQuery = useQuery as jest.Mock;
const mockDeleteBookmark = deleteBookmark as jest.MockedFunction<typeof deleteBookmark>;

it('BookmarksScreen menghapus bintang dan membatalkan cache saat tombol hapus ditekan', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({
      data: {
        items: [
          { id: 'b1', ref: 'kawah-putih', destination: { name: 'Kawah Putih', region: 'Bandung' } },
        ],
      },
    }),
  );
  mockDeleteBookmark.mockResolvedValueOnce(undefined as never);

  const { findByLabelText } = await render(<BookmarksScreen />);
  const removeButton = await findByLabelText('Hapus');
  fireEvent.press(removeButton);

  await waitFor(() => expect(mockDeleteBookmark).toHaveBeenCalledWith('b1'));
  expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['bookmarks', 'with-destinations'] });
});
