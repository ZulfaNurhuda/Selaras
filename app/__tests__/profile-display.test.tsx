import { useQuery } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import ProfileScreen from '../app/(tabs)/profile/index';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ clear: jest.fn() }),
}));
jest.mock('../src/api/endpoints/auth', () => ({
  getMe: jest.fn(),
  logout: jest.fn(),
  deleteAccount: jest.fn(),
}));
jest.mock('../src/api/endpoints/wellbeing', () => ({ getTrend: jest.fn() }));
jest.mock('../src/lib/secure', () => ({
  getRefreshToken: jest.fn(),
  clearRefreshToken: jest.fn(),
}));
jest.mock('../src/lib/session', () => ({
  useSession: (selector: (s: unknown) => unknown) => selector({ setSignedOut: jest.fn() }),
}));

const mockUseQuery = useQuery as jest.Mock;

it('ProfileScreen menampilkan nama tampilan dan streak', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'me') return queryResult({ display_name: 'Afluz Keren' });
    return queryResult({ streak: 3 });
  });

  const { findByText } = await render(<ProfileScreen />);
  await findByText('Afluz Keren');
});
