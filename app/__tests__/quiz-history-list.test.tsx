import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import QuizHistoryScreen from '../app/profile/quiz-history';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({ Stack: { Screen: () => null } }));
jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn() }));
jest.mock('../src/api/endpoints/wellbeing', () => ({ listQuizResults: jest.fn() }));

const mockUseQuery = useQuery as jest.Mock;

it('QuizHistoryScreen menampilkan daftar hasil kuis dengan skor dan tanggal', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({
      items: [
        { id: 'r1', topic_id: 'tidur-sehat', score: 4, total: 5, taken_at: '2026-11-20T08:00:00Z' },
      ],
    }),
  );

  const { findByText } = await render(<QuizHistoryScreen />);
  await findByText('tidur-sehat');
  await findByText(/4\/5/);
});
