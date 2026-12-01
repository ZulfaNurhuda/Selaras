import Constants from 'expo-constants';
import createClient, { type Middleware } from 'openapi-fetch';

import type { paths } from './schema';
import { clearRefreshToken, getRefreshToken, setRefreshToken } from '../lib/secure';
import { useSession } from '../lib/session';

// baseUrl adalah akar host IL saja (tanpa "/api/v1"): setiap path operasi di
// schema yang digenerate sudah memuat awalan itu sendiri (sesuai "servers: -
// url: /" di kontrak il.yaml), jadi menambah "/api/v1" di sini akan
// menggandakannya.
// Constants.expoConfig?.extra tidak pernah terisi di platform web, jadi
// EXPO_PUBLIC_API_URL (disuntik Metro langsung ke bundle) dibaca lebih dulu,
// sama seperti pola yang dipakai aplikasi Tourism dan Education.
const baseUrl =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  'http://localhost:8090';

const DEFAULT_TIMEOUT_MS = 10_000;
const timeouts = new WeakMap<Request, ReturnType<typeof setTimeout>>();

function requestId(): string {
  // Cukup unik untuk melacak satu permintaan di log, tidak perlu tahan tebak.
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const requestIdMiddleware: Middleware = {
  onRequest({ request }) {
    request.headers.set('X-Request-ID', requestId());
    return request;
  },
};

const authMiddleware: Middleware = {
  onRequest({ request }) {
    const token = useSession.getState().accessToken;
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`);
    }
    return request;
  },
};

const timeoutMiddleware: Middleware = {
  onRequest({ request }) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
    timeouts.set(request, timeoutId);
    return new Request(request, { signal: controller.signal });
  },
  onResponse({ request, response }) {
    const timeoutId = timeouts.get(request);
    if (timeoutId) clearTimeout(timeoutId);
  },
};

// refreshMutex memastikan banyak permintaan 401 yang terjadi bersamaan hanya
// memicu satu panggilan refresh, bukan satu per permintaan.
let refreshMutex: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshMutex) {
    refreshMutex = (async () => {
      const raw = await getRefreshToken();
      if (!raw) return null;
      try {
        const resp = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: raw }),
        });
        if (!resp.ok) throw new Error('refresh gagal');
        const body = await resp.json();
        await setRefreshToken(body.refresh_token);
        useSession.getState().setAccessToken(body.access_token);
        return body.access_token as string;
      } catch {
        await clearRefreshToken();
        useSession.getState().setSignedOut();
        return null;
      }
    })();
  }
  const result = await refreshMutex;
  refreshMutex = null;
  return result;
}

const authRetryOnce = new WeakSet<Request>();
// Isi request habis terpakai saat dikirim, jadi salinannya diambil sebelum fetch.
const retryCopies = new WeakMap<Request, Request>();

// onResponse yang tidak mengubah respons harus mengembalikan undefined: di HP respons
// fetch bukan instanceof Response global, sehingga openapi-fetch melempar error.
const refreshMiddleware: Middleware = {
  onRequest({ request }) {
    retryCopies.set(request, request.clone());
  },
  async onResponse({ request, response }) {
    if (response.status !== 401 || authRetryOnce.has(request)) return;
    const isAuthEndpoint = request.url.includes('/auth/');
    if (isAuthEndpoint) return;

    const newToken = await refreshAccessToken();
    if (!newToken) return;

    authRetryOnce.add(request);
    const retryReq = retryCopies.get(request)!;
    retryReq.headers.set('Authorization', `Bearer ${newToken}`);
    const retried = await fetch(retryReq);
    const body = retried.status === 204 ? null : await retried.text();
    return new Response(body, { status: retried.status, headers: retried.headers });
  },
};

export const api = createClient<paths>({ baseUrl });
api.use(timeoutMiddleware, authMiddleware, requestIdMiddleware, refreshMiddleware);

export { baseUrl };
