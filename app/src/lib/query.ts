import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '../api/errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 24 * 60 * 60 * 1000,
      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          (error.kind === 'unauthorized' || error.kind === 'client')
        ) {
          return false;
        }
        return failureCount < 1;
      },
      retryDelay: 1000,
      networkMode: 'offlineFirst',
      refetchOnReconnect: true,
    },
    mutations: {
      networkMode: 'online',
    },
  },
});

export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'selaras-query-cache',
});

export const PERSIST_MAX_AGE = 24 * 60 * 60 * 1000;
