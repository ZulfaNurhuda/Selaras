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

it('DestinationDetailScreen menampilkan cuaca, akses kesehatan, dan daftar persiapan saat data lengkap', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({
      data: {
        destination: { name: 'Kawah Putih' },
        readiness: {
          weather: { temp_max_c: 22, rain_probability_pct: 30 },
          medical_access: {
            access_score: 80,
            level: 'baik',
            nearest_facility: { name: 'Puskesmas Ciwidey', distance_km: 3.2, eta_min: 10 },
          },
          risk_factors: [],
          checklist: ['Bawa jaket', 'Bawa air minum'],
          related_topics: [{ id: 't1', title: 'Hipotermia ringan' }],
        },
      },
      meta: { partial: false, unavailable: [], stale: false },
    }),
  );

  const { findByText } = await render(<DestinationDetailScreen />);
  await findByText('Kawah Putih');
  await findByText('22°C • peluang hujan 30%');
  await findByText('Tingkat akses: Baik (skor 80)');
  await findByText('Bawa jaket');
  await findByText('Panduan umum, bukan nasihat medis.');
});
