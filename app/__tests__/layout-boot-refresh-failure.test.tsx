import { render, waitFor } from '@testing-library/react-native';

import { useSession } from '../src/lib/session';
import { getRefreshToken } from '../src/lib/secure';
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
const mockRefresh = refresh as jest.MockedFunction<typeof refresh>;

it('RootLayout tetap menganggap signedIn (mode offline) saat refresh gagal karena jaringan', async () => {
  mockGetRefreshToken.mockResolvedValueOnce('old-refresh-token');
  mockRefresh.mockRejectedValueOnce(new Error('network down'));

  await render(<RootLayout />);

  await waitFor(() => expect(useSession.getState().status).toBe('signedIn'));
  expect(useSession.getState().accessToken).toBe('');
});
