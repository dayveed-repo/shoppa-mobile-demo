import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { Text } from 'react-native';

import { api } from '@/lib/api';
import { resetTokenCacheForTests, saveTokens } from '@/lib/session';

import { ME_QUERY_KEY, SessionProvider, useSession } from './session-provider';
import type { AuthResponse } from './types';

const store = SecureStore as unknown as { __reset: () => void; __store: Map<string, string> };

const user = {
  id: 'u1',
  firstName: 'Ada',
  lastName: 'Obi',
  email: 'ada@mail.com',
  phone: '+2348031234567',
  avatarUrl: null,
  goal: 'BUY' as const,
  createdAt: '2026-12-28T00:00:00.000Z',
};
const auth: AuthResponse = { accessToken: 'a1', refreshToken: 'r1', user };

let session: ReturnType<typeof useSession>;
function Probe() {
  session = useSession();
  return <Text>{`${session.status}|${session.endedMessage ?? ''}`}</Text>;
}

async function renderProvider() {
  const queryClient = new QueryClient();
  await render(
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <Probe />
      </SessionProvider>
    </QueryClientProvider>,
  );
  return queryClient;
}

beforeEach(() => {
  store.__reset();
  resetTokenCacheForTests();
  jest.restoreAllMocks();
});

it('is signed out when nothing is stored', async () => {
  await renderProvider();
  expect(await screen.findByText('signedOut|')).toBeTruthy();
});

it('is signed in when tokens are stored (still signed in after a restart)', async () => {
  await saveTokens({ accessToken: 'a1', refreshToken: 'r1' });
  resetTokenCacheForTests();
  await renderProvider();
  expect(await screen.findByText('signedIn|')).toBeTruthy();
});

it('signIn stores the tokens securely and caches the user', async () => {
  const queryClient = await renderProvider();
  await screen.findByText('signedOut|');
  await act(() => session.signIn(auth));
  expect(screen.getByText('signedIn|')).toBeTruthy();
  expect(JSON.parse(store.__store.get('shoppa.session')!)).toEqual({ accessToken: 'a1', refreshToken: 'r1' });
  expect(queryClient.getQueryData(ME_QUERY_KEY)).toEqual(user);
});

it('signOut revokes the refresh token, then clears everything', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue(undefined);
  const queryClient = await renderProvider();
  await screen.findByText('signedOut|');
  await act(() => session.signIn(auth));
  await act(() => session.signOut());

  expect(request).toHaveBeenCalledWith(
    expect.objectContaining({ path: '/auth/logout', body: { refreshToken: 'r1' } }),
  );
  expect(screen.getByText('signedOut|')).toBeTruthy();
  expect(store.__store.has('shoppa.session')).toBe(false);
  expect(queryClient.getQueryData(ME_QUERY_KEY)).toBeUndefined();
});

it('signOut still works offline', async () => {
  jest.spyOn(api, 'request').mockRejectedValue(new TypeError('Network request failed'));
  await renderProvider();
  await screen.findByText('signedOut|');
  await act(() => session.signIn(auth));
  await act(() => session.signOut());
  expect(screen.getByText('signedOut|')).toBeTruthy();
  expect(store.__store.has('shoppa.session')).toBe(false);
});

it('when the API ends the session, signs out with the message for Log in', async () => {
  const fetchSpy = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 401 })) // /users/me
    .mockResolvedValueOnce(new Response(null, { status: 401 })); // refresh refused
  process.env.EXPO_PUBLIC_API_URL = 'http://api.test';
  await renderProvider();
  await screen.findByText('signedOut|');
  await act(() => session.signIn(auth));

  await act(() => api.request({ path: '/users/me' }).catch(() => undefined));
  await waitFor(() =>
    expect(screen.getByText('signedOut|Your session has ended. Please log in again.')).toBeTruthy(),
  );
  expect(fetchSpy).toHaveBeenCalledTimes(2);

  await act(async () => session.clearEndedMessage());
  expect(screen.getByText('signedOut|')).toBeTruthy();
});

it('marks a new account until Welcome is finished; log in never does', async () => {
  jest.spyOn(api, 'request').mockResolvedValue(undefined);
  await renderProvider();
  await screen.findByText('signedOut|');

  await act(() => session.signIn(auth));
  expect(session.isNewAccount).toBe(false);

  await act(() => session.signIn(auth, { newAccount: true }));
  expect(session.isNewAccount).toBe(true);
  await act(async () => session.finishWelcome());
  expect(session.isNewAccount).toBe(false);

  await act(() => session.signIn(auth, { newAccount: true }));
  await act(() => session.signOut());
  expect(session.isNewAccount).toBe(false);
});
