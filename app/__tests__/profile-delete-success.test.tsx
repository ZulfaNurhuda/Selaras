import { useQuery } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import { deleteAccount } from '../src/api/endpoints/auth';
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
const mockDeleteAccount = deleteAccount as jest.MockedFunction<typeof deleteAccount>;

it('ProfileScreen menghapus akun lalu signed out saat server mengizinkan', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'me') return queryResult({ display_name: 'Afluz Keren' });
    return queryResult(undefined);
  });
  mockDeleteAccount.mockResolvedValueOnce(undefined as never);
  // Alert.alert aslinya membuka dialog native; di sini langsung dipanggilkan
  // tombol destructive-nya supaya alur performDelete() teruji tanpa UI native.

  const { getByText } = await render(<ProfileScreen />);
  await act(async () => {
    fireEvent.press(getByText('Hapus akun'));
  });
  await act(async () => {
    fireEvent.press(getByText('Ya, hapus permanen'));
  });

  await waitFor(() => expect(mockDeleteAccount).toHaveBeenCalled());
  expect(mockClear).toHaveBeenCalled();
  expect(mockSetSignedOut).toHaveBeenCalled();
});
