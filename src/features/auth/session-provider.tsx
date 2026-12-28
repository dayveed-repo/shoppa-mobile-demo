import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { setSessionEndedHandler } from '@/lib/api';
import { errorMessages } from '@/lib/errors';
import { clearTokens, loadTokens, saveTokens } from '@/lib/session';

import { logout } from './auth-api';
import type { AuthResponse } from './types';

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionContextValue = {
  status: SessionStatus;
  /** Set when the API ended the session; Log in shows it once. */
  endedMessage: string | null;
  clearEndedMessage: () => void;
  /** True right after sign-up, until the user leaves Welcome. */
  isNewAccount: boolean;
  /** Saves the tokens from sign-up or log in and caches the user. */
  signIn: (auth: AuthResponse, options?: { newAccount?: boolean }) => Promise<void>;
  /** Leaves Welcome for Home. */
  finishWelcome: () => void;
  /** Revokes the refresh token (best effort), then clears everything. */
  signOut: () => Promise<void>;
};

export const ME_QUERY_KEY = ['me'] as const;

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Whether someone is signed in, based on the stored tokens. Reading them is
 * the only start-up work: the user's details load through TanStack Query
 * (`ME_QUERY_KEY`), so being offline at launch doesn't sign anyone out.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [endedMessage, setEndedMessage] = useState<string | null>(null);
  const [isNewAccount, setIsNewAccount] = useState(false);

  useEffect(() => {
    let active = true;
    loadTokens().then((tokens) => {
      if (active) setStatus(tokens ? 'signedIn' : 'signedOut');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSessionEndedHandler(() => {
      queryClient.clear();
      setEndedMessage(errorMessages.unauthorized);
      setStatus('signedOut');
    });
    return () => setSessionEndedHandler(() => {});
  }, [queryClient]);

  const signIn = useCallback(
    async (auth: AuthResponse, options?: { newAccount?: boolean }) => {
      await saveTokens({ accessToken: auth.accessToken, refreshToken: auth.refreshToken });
      queryClient.setQueryData(ME_QUERY_KEY, auth.user);
      setEndedMessage(null);
      setIsNewAccount(Boolean(options?.newAccount));
      setStatus('signedIn');
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    const tokens = await loadTokens();
    if (tokens) {
      // Logging out works offline too: the server copy expires on its own.
      await logout(tokens.refreshToken).catch(() => undefined);
    }
    await clearTokens();
    queryClient.clear();
    setIsNewAccount(false);
    setStatus('signedOut');
  }, [queryClient]);

  const value = useMemo(
    () => ({
      status,
      endedMessage,
      clearEndedMessage: () => setEndedMessage(null),
      isNewAccount,
      signIn,
      finishWelcome: () => setIsNewAccount(false),
      signOut,
    }),
    [status, endedMessage, isNewAccount, signIn, signOut],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>.');
  return value;
}
