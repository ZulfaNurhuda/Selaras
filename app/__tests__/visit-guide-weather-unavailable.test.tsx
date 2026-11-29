import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import DestinationDetailScreen from '../app/explore/[ref]';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ ref: 'kawah-putih' }),
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('../src/api/endpoints/explore', () => ({
  getVisitGuide: jest.fn(),
  listBookmarksWithDestinations: jest.fn(),
  addBookmark: jest.fn(),
  deleteBookmark: jest.fn(),
}));

const mockUseQuery = useQuery as jest.Mock;

it('DestinationDetailScreen menampilkan pesan cuaca tidak tersedia dan banner partial saat weather null', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({
      data: {
        destination: { name: 'Kawah Putih' },
        readiness: {
          weather: null,
          medical_access: { access_score: 60, level: 'cukup', nearest_facility: null },
          risk_factors: [],
          checklist: ['Bawa masker'],
          related_topics: [],
        },
      },
      meta: { partial: true, unavailable: ['weather'], stale: false },
    }),
  );

  const { findByText } = await render(<DestinationDetailScreen />);
  await findByText('Sebagian data tidak tersedia');
  await findByText('Data cuaca tidak tersedia');
  await findByText('Tingkat akses: Cukup (skor 60)');
});
