import type { UseQueryResult } from '@tanstack/react-query';
import type { ComponentProps, ReactNode } from 'react';
import { View } from 'react-native';

import { ApiError } from '../api/errors';
import { strings } from '../strings';
import { EmptyState, ErrorState, ListSkeleton } from './StateViews';

type Props<T> = {
  query: UseQueryResult<T, unknown>;
  isEmpty?: (data: T) => boolean;
  empty: ComponentProps<typeof EmptyState>;
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
};

function messageFor(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === 'network') return strings.common.networkError;
    if (error.kind === 'server') return strings.common.serverError;
    return error.message;
  }
  return strings.common.unknownError;
}

// QueryBoundary menyeragamkan lima keadaan layar yang memuat data: memuat
// pertama (skeleton), sukses dengan konten, kosong, error tanpa data, dan
// error dengan data tersimpan (konten lama tetap tampil).
export function QueryBoundary<T>({ query, isEmpty, empty, skeleton, children }: Props<T>) {
  if (query.isPending) {
    return <>{skeleton ?? <ListSkeleton />}</>;
  }
  if (query.isError && query.data === undefined) {
    return <ErrorState message={messageFor(query.error)} onRetry={() => query.refetch()} />;
  }
  if (query.data === undefined) {
    return <ListSkeleton />;
  }
  if (isEmpty?.(query.data)) {
    return <EmptyState {...empty} />;
  }
  return <View>{children(query.data)}</View>;
}
