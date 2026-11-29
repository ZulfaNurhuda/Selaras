import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { login } from '../src/api/endpoints/auth';
import LoginScreen from '../app/(auth)/login';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/api/endpoints/auth', () => ({ login: jest.fn() }));
jest.mock('../src/lib/secure', () => ({ setRefreshToken: jest.fn() }));

const mockSetSignedIn = jest.fn();
jest.mock('../src/lib/session', () => ({
  useSession: (selector: (s: { setSignedIn: typeof mockSetSignedIn }) => unknown) =>
    selector({ setSignedIn: mockSetSignedIn }),
}));

const mockLogin = login as jest.MockedFunction<typeof login>;

it('LoginScreen memanggil setSignedIn dengan token dan nama saat login berhasil', async () => {
  mockLogin.mockResolvedValueOnce({
    access_token: 'tok',
    refresh_token: 'ref',
    token_type: 'Bearer',
    expires_in: 900,
    user: { display_name: 'Budi' },
  });
  const { getByLabelText, getByRole } = await render(<LoginScreen />);
  fireEvent.changeText(getByLabelText('Email'), 'a@b.com');
  fireEvent.changeText(getByLabelText('Kata sandi'), 'sandisandi1');
  fireEvent.press(getByRole('button', { name: 'Masuk' }));

  await waitFor(() => expect(mockSetSignedIn).toHaveBeenCalledWith('tok', 'Budi'));
});
