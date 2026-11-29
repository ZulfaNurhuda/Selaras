import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import QuizScreen from '../app/learn/quiz/[topicId]';
import { errorQueryResult } from './testUtils';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({ topicId: 'tidur-sehat' }),
}));
jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn() }));
jest.mock('../src/api/endpoints/wellbeing', () => ({ getTopic: jest.fn() }));
jest.mock('../src/api/endpoints/quiz', () => ({
  getTopicQuiz: jest.fn(),
  startQuizAttempt: jest.fn(),
  submitQuizAttempt: jest.fn(),
}));

const mockUseQuery = useQuery as jest.Mock;

it('QuizScreen menampilkan pesan belum tersedia saat quizQuery gagal', async () => {
  mockUseQuery.mockReturnValue(errorQueryResult(new Error('not found')));

  const { findByText } = await render(<QuizScreen />);
  await findByText('Kuis belum tersedia');
});
