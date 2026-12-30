import { useCallback, useRef } from 'react';

import { uuid } from './uuid';

/**
 * The `clientId` a money request sends, so the API counts it once
 * (prompts/08-wallet-payments.md). Asking again for the same request gives the
 * same id, so a retry after a failure or a lost answer is matched to the
 * first try; a different request (another amount, another count) gets a new
 * one. Call `reset` once a request has gone through, or when its sheet closes.
 */
export function useRequestId() {
  const last = useRef<{ key: string; id: string } | null>(null);

  const idFor = useCallback((request: unknown) => {
    const key = JSON.stringify(request) ?? '';
    if (!last.current || last.current.key !== key) last.current = { key, id: uuid() };
    return last.current.id;
  }, []);

  const reset = useCallback(() => {
    last.current = null;
  }, []);

  return { idFor, reset };
}
