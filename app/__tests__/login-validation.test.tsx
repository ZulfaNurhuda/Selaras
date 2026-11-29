// Catatan: tiap skenario interaktif untuk LoginScreen ada di berkas tersendiri
// (bukan digabung dalam satu describe). Kombinasi RN 0.88 + React 19.3 +
// @testing-library/react-native v14 di proyek ini meninggalkan act() scope
// yang bocor antar `it` dalam satu berkas saat beberapa render() async
// berinteraksi dengan form async (react-hook-form + zodResolver), membuat
// `it` kedua dan seterusnya gagal menemukan elemen padahal lolos sendirian.
// Satu test per berkas memberi tiap test modul dan tumpukan act() yang bersih.
import { fireEvent, render } from '@testing-library/react-native';

import { login } from '../src/api/endpoints/auth';
import LoginScreen from '../app/(auth)/login';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/api/endpoints/auth', () => ({ login: jest.fn() }));
jest.mock('../src/lib/secure', () => ({ setRefreshToken: jest.fn() }));
jest.mock('../src/lib/session', () => ({ useSession: () => jest.fn() }));

const mockLogin = login as jest.MockedFunction<typeof login>;

it('LoginScreen menolak submit dan menampilkan pesan validasi saat email tidak valid', async () => {
  const { getByLabelText, getByRole, findByText } = await render(<LoginScreen />);
  fireEvent.changeText(getByLabelText('Email'), 'bukan-email');
  fireEvent.changeText(getByLabelText('Kata sandi'), 'sandisandi1');
  fireEvent.press(getByRole('button', { name: 'Masuk' }));

  await findByText('Format email tidak valid');
  expect(mockLogin).not.toHaveBeenCalled();
});
