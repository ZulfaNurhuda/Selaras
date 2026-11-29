export type ApiErrorKind = 'network' | 'timeout' | 'server' | 'client' | 'unauthorized';

export class ApiError extends Error {
  status: number;
  code: string;
  kind: ApiErrorKind;
  details?: { field?: string; issue: string }[];

  constructor(
    status: number,
    code: string,
    message: string,
    kind: ApiErrorKind,
    details?: { field?: string; issue: string }[],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.kind = kind;
    this.details = details;
  }
}

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status >= 500) return 'server';
  if (status >= 400) return 'client';
  return 'server';
}
