import { render, waitFor } from '@testing-library/react-native';

import { useSession } from '../src/lib/session';
import { getRefreshToken, setRefreshToken } from '../src/lib/secure';
import { refresh } from '../src/api/endpoints/auth';
import RootLayout from '../app/_layout';

jest.mock('@tanstack/react-query-persist-client', () => ({
  PersistQueryClientProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-router', () => ({
  Stack: () => null,
  useRouter: () => ({ replace: jest.fn() }),
  useSegments: () => ['(tabs)'],
}));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve()),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('../src/api/endpoints/auth', () => ({ refresh: jest.fn() }));
jest.mock('../src/lib/secure', () => ({ getRefreshToken: jest.fn(), setRefreshToken: jest.fn() }));
jest.mock('../src/lib/query', () => ({ queryClient: {}, persister: {}, PERSIST_MAX_AGE: 0 }));

const mockGetRefreshToken = getRefreshToken as jest.MockedFunction<typeof getRefreshToken>;
const mockSetRefreshToken = setRefreshToken as jest.MockedFunction<typeof setRefreshToken>;
const mockRefresh = refresh as jest.MockedFunction<typeof refresh>;

it('RootLayout menukar refresh token lama ke sesi signedIn baru saat refresh berhasil', async () => {
  mockGetRefreshToken.mockResolvedValueOnce('old-refresh-token');
  mockRefresh.mockResolvedValueOnce({
    access_token: 'access-abc',
    refresh_token: 'new-refresh-token',
    user: { display_name: 'Afluz Keren' },
  } as never);

  await render(<RootLayout />);

  await waitFor(() => expect(useSession.getState().status).toBe('signedIn'));
  expect(useSession.getState().displayName).toBe('Afluz Keren');
  expect(mockSetRefreshToken).toHaveBeenCalledWith('new-refresh-token');
});
