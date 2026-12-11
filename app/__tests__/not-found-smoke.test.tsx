import { render } from '@testing-library/react-native';

import NotFoundScreen from '../app/+not-found';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  Link: ({ children }: { children: React.ReactNode }) =>
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react').createElement('Text', null, children),
}));

// Layar ini tidak punya logika keputusan (hanya teks statis dan satu tautan),
// jadi cakupannya sengaja dibatasi pada smoke test: merender tanpa melempar.
it('NotFoundScreen merender tanpa error', async () => {
  const { findByText } = await render(<NotFoundScreen />);
  await findByText('Halaman tidak ditemukan.');
});
