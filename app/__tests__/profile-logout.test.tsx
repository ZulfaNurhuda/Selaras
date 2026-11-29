import { useQuery } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import { logout } from '../src/api/endpoints/auth';
import { clearRefreshToken, getRefreshToken } from '../src/lib/secure';
import ProfileScreen from '../app/(tabs)/profile/index';
import { queryResult } from './testUtils';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
const mockClear = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ clear: mockClear }),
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
const mockSetSignedOut = jest.fn();
jest.mock('../src/lib/session', () => ({
  useSession: (selector: (s: unknown) => unknown) => selector({ setSignedOut: mockSetSignedOut }),
}));

const mockUseQuery = useQuery as jest.Mock;
const mockLogout = logout as jest.MockedFunction<typeof logout>;
const mockGetRefreshToken = getRefreshToken as jest.MockedFunction<typeof getRefreshToken>;
const mockClearRefreshToken = clearRefreshToken as jest.MockedFunction<typeof clearRefreshToken>;

it('ProfileScreen memanggil logout server, membersihkan token, lalu signed out', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'me') return queryResult({ display_name: 'Afluz Keren' });
    return queryResult(undefined);
  });
  mockGetRefreshToken.mockResolvedValueOnce('refresh-token-abc');
  mockLogout.mockResolvedValueOnce(undefined as never);

  const { getByText } = await render(<ProfileScreen />);
  await act(async () => {
    fireEvent.press(getByText('Keluar'));
  });
  await act(async () => {
    fireEvent.press(getByText('Ya, keluar'));
  });

  await waitFor(() => expect(mockLogout).toHaveBeenCalledWith('refresh-token-abc'));
  expect(mockClearRefreshToken).toHaveBeenCalled();
  expect(mockClear).toHaveBeenCalled();
  expect(mockSetSignedOut).toHaveBeenCalled();
});
