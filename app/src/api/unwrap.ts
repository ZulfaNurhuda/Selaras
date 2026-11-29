import { strings } from '../strings';
import { ApiError, kindFromStatus } from './errors';

type FetchResult<T> = { data?: T; error?: unknown; response: Response };

// unwrap menyeragamkan hasil openapi-fetch: data dikembalikan langsung, error
// jaringan atau HTTP dilempar sebagai ApiError supaya pemanggil (hook React
// Query) hanya perlu menangani satu bentuk error di semua tempat.
export function unwrap<T>(result: FetchResult<T>): T {
  if (result.error !== undefined) {
    const body = result.error as {
      error?: { code?: string; message?: string; details?: { field?: string; issue: string }[] };
    };
    const status = result.response?.status ?? 0;
    const kind = kindFromStatus(status);
    throw new ApiError(
      status,
      body?.error?.code ?? 'unknown',
      body?.error?.message ?? strings.common.unknownError,
      kind,
      body?.error?.details,
    );
  }
  if (result.data === undefined) {
    throw new ApiError(
      result.response?.status ?? 0,
      'empty_response',
      strings.common.unknownError,
      'server',
    );
  }
  return result.data;
}

export type Envelope<T> = {
  data: T;
  meta: { partial: boolean; unavailable: string[]; stale: boolean };
};
