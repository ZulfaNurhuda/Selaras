import { render } from '@testing-library/react-native';

import LoginScreen from '../app/(auth)/login';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/api/endpoints/auth', () => ({ login: jest.fn() }));
jest.mock('../src/lib/secure', () => ({ setRefreshToken: jest.fn() }));
jest.mock('../src/lib/session', () => ({ useSession: () => jest.fn() }));

it('LoginScreen menampilkan form kosong dengan tombol Masuk pada kondisi awal', async () => {
  const { getByRole, getByText } = await render(<LoginScreen />);
  expect(getByRole('button', { name: 'Masuk' })).toBeTruthy();
  expect(getByText('Email')).toBeTruthy();
  expect(getByText('Kata sandi')).toBeTruthy();
});
