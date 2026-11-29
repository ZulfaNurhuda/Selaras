import { useQuery } from '@tanstack/react-query';
import { act, render } from '@testing-library/react-native';

import QuizScreen from '../app/learn/quiz/[topicId]';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({ topicId: 'tidur' }),
}));
jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn() }));
jest.mock('../src/api/endpoints/wellbeing', () => ({ getTopic: jest.fn() }));
jest.mock('../src/api/endpoints/quiz', () => ({
  getTopicQuiz: jest.fn(),
  startQuizAttempt: jest.fn(),
  submitQuizAttempt: jest.fn(),
}));

it('menunggu kuis dibuat, lalu menawarkan coba lagi setelah 90 detik', async () => {
  jest.useFakeTimers();
  (useQuery as jest.Mock).mockReturnValue({ data: { status: 'preparing' }, refetch: jest.fn() });

  const screen = await render(<QuizScreen />);
  screen.getByText('Kuis sedang disiapkan');
  await act(async () => {
    jest.advanceTimersByTime(90_000);
  });
  screen.getByText('Kuis masih disiapkan. Coba lagi sebentar.');
  screen.getByText('Coba lagi');
  jest.useRealTimers();
});
