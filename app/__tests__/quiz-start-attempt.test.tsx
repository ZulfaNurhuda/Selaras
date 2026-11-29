import { useQuery } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';

import { startQuizAttempt } from '../src/api/endpoints/quiz';
import QuizScreen from '../app/learn/quiz/[topicId]';
import { queryResult } from './testUtils';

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
const mockStartQuizAttempt = startQuizAttempt as jest.MockedFunction<typeof startQuizAttempt>;

it('QuizScreen memulai attempt dan menampilkan daftar pertanyaan setelah tombol Mulai ditekan', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({ quiz_id: 'q1', title: 'Kuis Tidur Sehat', question_count: 1 }),
  );
  mockStartQuizAttempt.mockResolvedValueOnce({
    attempt_id: 'a1',
    quiz_id: 'q1',
    expires_at: '2026-11-23T09:00:00Z',
    questions: [{ id: 'q1-1', text: 'Berapa jam tidur ideal?', options: ['4 jam', '7-8 jam'] }],
  });

  const { getByText, findByText } = await render(<QuizScreen />);
  fireEvent.press(getByText('Mulai'));

  await findByText('Berapa jam tidur ideal?');
  await findByText('7-8 jam');
  expect(mockStartQuizAttempt).toHaveBeenCalledWith('q1');
});
