import { useQuery } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import { ApiError } from '../src/api/errors';
import { deleteAccount } from '../src/api/endpoints/auth';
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
const mockDeleteAccount = deleteAccount as jest.MockedFunction<typeof deleteAccount>;

it('ProfileScreen menampilkan pesan blokir saat server menolak penghapusan karena kuis belum tersedia', async () => {
  mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === 'me') return queryResult({ display_name: 'Afluz Keren' });
    return queryResult(undefined);
  });
  mockDeleteAccount.mockRejectedValueOnce(
    new ApiError(409, 'dependency_unavailable', 'blocked', 'client'),
  );

  const { getByText, findByText } = await render(<ProfileScreen />);
  await act(async () => {
    fireEvent.press(getByText('Hapus akun'));
  });
  await act(async () => {
    fireEvent.press(getByText('Ya, hapus permanen'));
  });

  await findByText('Akun belum dihapus karena layanan kuis tidak tersedia. Coba lagi nanti.');
  await waitFor(() => expect(mockDeleteAccount).toHaveBeenCalled());
});
