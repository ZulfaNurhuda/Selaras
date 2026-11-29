import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import TopicDetailScreen from '../app/learn/[topicId]';
import { queryResult } from './testUtils';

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

it('TopicDetailScreen merender judul, isi markdown, dan tombol mulai kuis saat kuis tersedia', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'health-topics') {
      return queryResult({
        title: 'Tidur Sehat',
        body_md: '# Pentingnya tidur\n\n- Tidur 7-8 jam per malam',
      });
    }
    return queryResult({ quiz_id: 'q1' });
  });

  const { findByText } = await render(<TopicDetailScreen />);
  await findByText('Tidur Sehat');
  await findByText('Pentingnya tidur');
  await findByText('•  Tidur 7-8 jam per malam');
  await findByText('Mulai kuis');
});
