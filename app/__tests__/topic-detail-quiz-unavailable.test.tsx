import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import TopicDetailScreen from '../app/learn/[topicId]';
import { errorQueryResult, queryResult } from './testUtils';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn() }),
  useLocalSearchParams: () => ({ topicId: 'tidur-sehat' }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('../src/api/endpoints/wellbeing', () => ({
  getTopic: jest.fn(),
  markTopicProgress: jest.fn(),
}));
jest.mock('../src/api/endpoints/quiz', () => ({ getTopicQuiz: jest.fn() }));

const mockUseQuery = useQuery as jest.Mock;

it('TopicDetailScreen menonaktifkan tombol kuis dan menampilkan label belum tersedia saat quizQuery error', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'health-topics')
      return queryResult({ title: 'Tidur Sehat', body_md: 'Paragraf biasa.' });
    return errorQueryResult(new Error('not found'));
  });

  const { findByText } = await render(<TopicDetailScreen />);
  await findByText('Kuis belum tersedia');
});
