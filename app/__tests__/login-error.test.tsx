import { fireEvent, render } from '@testing-library/react-native';

import { ApiError } from '../src/api/errors';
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

it('LoginScreen menampilkan pesan error dari server saat kredensial salah, tanpa masuk', async () => {
  mockLogin.mockRejectedValueOnce(
    new ApiError(401, 'unauthorized', 'Email atau kata sandi salah', 'unauthorized'),
  );
  const { getByLabelText, getByRole, findByText } = await render(<LoginScreen />);
  fireEvent.changeText(getByLabelText('Email'), 'a@b.com');
  fireEvent.changeText(getByLabelText('Kata sandi'), 'sandisandi1');
  fireEvent.press(getByRole('button', { name: 'Masuk' }));

  await findByText('Email atau kata sandi salah');
  expect(mockSetSignedIn).not.toHaveBeenCalled();
});
