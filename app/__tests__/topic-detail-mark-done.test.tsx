import { useQuery } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { markTopicProgress } from '../src/api/endpoints/wellbeing';
import TopicDetailScreen from '../app/learn/[topicId]';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn() }),
  useLocalSearchParams: () => ({ topicId: 'tidur-sehat' }),
}));
const mockInvalidate = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
jest.mock('../src/api/endpoints/wellbeing', () => ({
  getTopic: jest.fn(),
  markTopicProgress: jest.fn(),
}));
jest.mock('../src/api/endpoints/quiz', () => ({ getTopicQuiz: jest.fn() }));

const mockUseQuery = useQuery as jest.Mock;
const mockMarkTopicProgress = markTopicProgress as jest.MockedFunction<typeof markTopicProgress>;

it('TopicDetailScreen menandai topik selesai lalu membatalkan cache progres dan rekomendasi', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'health-topics')
      return queryResult({ title: 'Tidur Sehat', body_md: 'Paragraf biasa.' });
    return queryResult({ quiz_id: 'q1' });
  });
  mockMarkTopicProgress.mockResolvedValueOnce(undefined as never);

  const { getByText } = await render(<TopicDetailScreen />);
  fireEvent.press(getByText('Tandai selesai'));

  await waitFor(() => expect(mockMarkTopicProgress).toHaveBeenCalledWith('tidur-sehat'));
  expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['literacy', 'progress'] });
  expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['literacy', 'recommendations'] });
});
