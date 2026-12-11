import { render } from '@testing-library/react-native';

import { useSession } from '../src/lib/session';
import Index from '../app/index';

jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) =>
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react').createElement('Text', null, `redirect:${href}`),
}));

it('Index mengarahkan ke layar login saat status bukan signedIn', async () => {
  useSession.setState({ status: 'signedOut' });

  const { findByText } = await render(<Index />);
  await findByText('redirect:/(auth)/login');
});
