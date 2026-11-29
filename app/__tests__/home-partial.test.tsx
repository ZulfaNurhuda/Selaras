import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import HomeScreen from '../app/(tabs)/index';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn() }));
jest.mock('../src/api/endpoints/wellbeing', () => ({
  getTrend: jest.fn(),
  listCheckins: jest.fn(),
  getRecommendations: jest.fn(),
}));

const mockUseQuery = useQuery as jest.Mock;

it('HomeScreen menampilkan banner partial saat tren punya flags', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'wellbeing') {
      return queryResult({
        days: [{ date: '2026-11-21', mood: 3 }],
        averages: { mood: 3, energy: 3, sleep: 3, stress: 3 },
        streak: 1,
        flags: ['education'],
      });
    }
    if (queryKey[0] === 'checkins') return queryResult({ items: [] });
    return queryResult({ items: [] });
  });

  const { findByText } = await render(<HomeScreen />);
  await findByText('Sebagian data tidak tersedia');
});
