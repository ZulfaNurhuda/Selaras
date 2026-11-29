import { api } from '../client';
import { unwrap } from '../unwrap';

export type TokenPair = {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
  user?: { display_name: string };
};

export async function login(email: string, password: string): Promise<TokenPair> {
  return unwrap(await api.POST('/api/v1/auth/login', { body: { email, password } }));
}

export async function register(
  email: string,
  password: string,
  displayName: string,
): Promise<TokenPair> {
  return unwrap(
    await api.POST('/api/v1/auth/register', {
      body: { email, password, display_name: displayName },
    }),
  );
}

export async function refresh(refreshToken: string): Promise<TokenPair> {
  return unwrap(await api.POST('/api/v1/auth/refresh', { body: { refresh_token: refreshToken } }));
}

export async function logout(refreshToken: string): Promise<void> {
  await api.POST('/api/v1/auth/logout', { body: { refresh_token: refreshToken } });
}

export async function getMe(): Promise<{ display_name: string; email: string }> {
  return unwrap(await api.GET('/api/v1/me', {}));
}

export async function deleteAccount(): Promise<void> {
  const res = await api.DELETE('/api/v1/account', {});
  if (res.error) {
    unwrap(res);
  }
}
