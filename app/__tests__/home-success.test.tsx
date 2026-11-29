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
  listTopics: jest.fn(),
}));

const mockUseQuery = useQuery as jest.Mock;

const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

it('HomeScreen menampilkan streak, rata-rata bulan, dan rekomendasi saat sudah check-in', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'wellbeing') {
      return queryResult({
        days: [
          { date: '2026-11-20', mood: 4 },
          { date: '2026-11-21', mood: 3 },
        ],
        averages: { mood: 3.5, energy: 3, sleep: 3, stress: 2 },
        streak: 5,
        flags: [],
      });
    }
    if (queryKey[0] === 'checkins')
      return queryResult({
        items: [{ date: today, mood: 4, energy: 4, sleep: 3, stress: 2 }],
      });
    if (queryKey[0] === 'health-topics')
      return queryResult({ items: [{ id: 't1', est_read_min: 6 }] });
    return queryResult({
      items: [{ topic_id: 't1', title: 'Topik Tidur', reason: 'Skor tidurmu rendah' }],
    });
  });

  const { findByText } = await render(<HomeScreen />);
  await findByText('5 hari berturut-turut');
  await findByText('Bulan ini');
  await findByText('4,0');
  await findByText('Topik Tidur');
  await findByText('6 menit baca');
});
