// Di HP, fetch mengembalikan objek yang bukan instanceof Response global.
// Middleware tidak boleh mengembalikannya lagi, openapi-fetch akan melempar error.
jest.mock('expo-constants', () => ({ __esModule: true, default: {} }));

jest.mock('../src/lib/secure', () => ({}));

it('menerima respons fetch yang bukan instanceof Response global', async () => {
  const body = JSON.stringify({ access_token: 'a' });
  globalThis.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    headers: new Headers(),
    text: async () => body,
    json: async () => JSON.parse(body),
  })) as unknown as typeof fetch;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { api } = require('../src/api/client');

  const res = await api.POST('/api/v1/auth/login', { body: { email: 'e', password: 'p' } });

  expect(res.data).toEqual({ access_token: 'a' });
});
