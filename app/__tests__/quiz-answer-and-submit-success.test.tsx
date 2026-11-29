import { useQuery } from '@tanstack/react-query';
import { act, fireEvent, render } from '@testing-library/react-native';

import { startQuizAttempt, submitQuizAttempt } from '../src/api/endpoints/quiz';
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
const mockSubmitQuizAttempt = submitQuizAttempt as jest.MockedFunction<typeof submitQuizAttempt>;

it('QuizScreen memilih jawaban, mengaktifkan tombol kirim, lalu menampilkan skor dan ulasan saat submit sukses', async () => {
  mockUseQuery.mockReturnValue(
    queryResult({ quiz_id: 'q1', title: 'Kuis Tidur Sehat', question_count: 1 }),
  );
  mockStartQuizAttempt.mockResolvedValueOnce({
    attempt_id: 'a1',
    quiz_id: 'q1',
    expires_at: '2026-11-23T09:00:00Z',
    questions: [{ id: 'q1-1', text: 'Berapa jam tidur ideal?', options: ['4 jam', '7-8 jam'] }],
  });
  mockSubmitQuizAttempt.mockResolvedValueOnce({
    score: 1,
    total: 1,
    saved: true,
    review: [
      {
        question_id: 'q1-1',
        chosen_index: 1,
        correct_index: 1,
        explanation: 'Tidur 7-8 jam menjaga kesehatan.',
      },
    ],
  });

  const { getByText, findByText } = await render(<QuizScreen />);
  fireEvent.press(getByText('Mulai'));
  await findByText('7-8 jam');

  await act(async () => {
    fireEvent.press(getByText('7-8 jam'));
  });
  await act(async () => {
    fireEvent.press(getByText('Kirim jawaban'));
  });

  await findByText('1/1');
  await findByText('Tidur 7-8 jam menjaga kesehatan.');
  expect(mockSubmitQuizAttempt).toHaveBeenCalledWith('a1', 'tidur-sehat', [
    { question_id: 'q1-1', option_index: 1 },
  ]);
});
