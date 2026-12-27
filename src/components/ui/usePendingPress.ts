import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shared press handling for every async control (Button, Pill).
 *
 * - `onPress` may return a promise: the control is busy until it settles.
 * - Or the caller passes `loading` (e.g. a mutation's `isPending`).
 * - A press is ignored while busy. A ref lock also blocks a second tap that
 *   lands before React re-renders with the busy state.
 * - A rejected promise ends the busy state so the user can retry; showing the
 *   error is the caller's job (pass `error` to the control).
 */
export function usePendingPress(
  onPress: (() => unknown) | undefined,
  loading = false,
  disabled = false,
) {
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(true);
  const sawLoading = useRef(false);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (releaseTimer.current) clearTimeout(releaseTimer.current);
    };
  }, []);

  // With `loading`, release the lock once the work has started and finished.
  useEffect(() => {
    if (loading) {
      sawLoading.current = true;
      if (releaseTimer.current) clearTimeout(releaseTimer.current);
    } else if (sawLoading.current) {
      sawLoading.current = false;
      locked.current = false;
    }
  }, [loading]);

  const busy = pending || loading;

  const handlePress = useCallback(() => {
    if (locked.current || busy || disabled || !onPress) return;
    locked.current = true;

    let result: unknown;
    try {
      result = onPress();
    } catch (error) {
      locked.current = false;
      throw error;
    }

    if (result && typeof (result as Promise<unknown>).then === 'function') {
      setPending(true);
      (result as Promise<unknown>)
        .catch(() => undefined)
        .finally(() => {
          locked.current = false;
          if (mounted.current) setPending(false);
        });
      return;
    }

    // Synchronous handler (e.g. `mutation.mutate()` or navigation): hold the
    // lock briefly so a fast double tap can't fire twice before `loading`
    // turns true; the `loading` effect above takes over if it does.
    releaseTimer.current = setTimeout(() => {
      if (!sawLoading.current) locked.current = false;
    }, 500);
  }, [busy, disabled, onPress]);

  return { busy, handlePress };
}
