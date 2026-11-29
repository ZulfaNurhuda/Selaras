import { ApiError, kindFromStatus } from '../src/api/errors';
import { unwrap } from '../src/api/unwrap';

describe('kindFromStatus', () => {
  it('memetakan 401 ke unauthorized', () => {
    expect(kindFromStatus(401)).toBe('unauthorized');
  });
  it('memetakan 4xx selain 401 ke client', () => {
    expect(kindFromStatus(400)).toBe('client');
    expect(kindFromStatus(404)).toBe('client');
    expect(kindFromStatus(422)).toBe('client');
  });
  it('memetakan 5xx ke server', () => {
    expect(kindFromStatus(500)).toBe('server');
    expect(kindFromStatus(503)).toBe('server');
  });
});

describe('unwrap', () => {
  it('mengembalikan data langsung bila tidak ada error', () => {
    const result = unwrap({
      data: { hello: 'world' },
      response: new Response(null, { status: 200 }),
    });
    expect(result).toEqual({ hello: 'world' });
  });

  it('melempar ApiError dengan kode dan pesan dari badan error', () => {
    const result = {
      error: { error: { code: 'conflict', message: 'Email sudah terdaftar' } },
      response: new Response(null, { status: 409 }),
    };
    expect(() => unwrap(result)).toThrow(ApiError);
    try {
      unwrap(result);
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).code).toBe('conflict');
      expect((e as ApiError).message).toBe('Email sudah terdaftar');
      expect((e as ApiError).status).toBe(409);
    }
  });

  it('melempar ApiError saat data dan error sama-sama tidak ada', () => {
    expect(() => unwrap({ response: new Response(null, { status: 204 }) })).toThrow(ApiError);
  });
});
