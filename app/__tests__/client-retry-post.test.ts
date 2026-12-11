jest.mock('expo-constants', () => ({ __esModule: true, default: {} }));
jest.mock('../src/lib/secure', () => ({
  getRefreshToken: async () => 'r',
  setRefreshToken: async () => {},
  clearRefreshToken: async () => {},
}));

it('mengulang POST beserta isinya setelah token diperbarui', async () => {
  const bodies: string[] = [];
  globalThis.fetch = jest.fn(async (input: Request | string) => {
    if (typeof input === 'string') {
      return new Response(JSON.stringify({ access_token: 'baru', refresh_token: 'r2' }));
    }
    bodies.push(await input.text());
    return new Response('{}', { status: bodies.length === 1 ? 401 : 200 });
  }) as unknown as typeof fetch;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { api } = require('../src/api/client');

  const res = await api.POST('/api/v1/checkins', { body: { mood: 3 } as never });

  expect(res.response.status).toBe(200);
  expect(bodies).toEqual(['{"mood":3}', '{"mood":3}']);
});
