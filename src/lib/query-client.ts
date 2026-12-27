import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { isRetryableError } from './errors';

/** Retries after the first failure (so up to 3 tries in all). */
export const MAX_RETRIES = 2;

/** Retry network failures, timeouts and 5xx; never 4xx. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_RETRIES && isRetryableError(error);
}

/** 1 s, 2 s, 4 s… capped at 8 s. */
export function retryDelay(attempt: number): number {
  return Math.min(1000 * 2 ** attempt, 8000);
}

/**
 * One client for the app. Mutations get the same retry rule; any mutation
 * that moves money (pay, top up) must send an idempotency key so a retry
 * can't charge twice.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        retryDelay,
      },
      mutations: {
        retry: shouldRetry,
        retryDelay,
      },
    },
  });
}

/** Refetch stale queries when the app comes back to the foreground. */
export function listenToAppFocus(): () => void {
  if (Platform.OS === 'web') return () => {};
  const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
    focusManager.setFocused(status === 'active');
  });
  return () => subscription.remove();
}
