import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ME_QUERY_KEY } from '@/features/auth/session-provider';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { loadTokens, resetTokenCacheForTests, saveTokens } from '@/lib/session';

import { useSetNewPassword, useUpdateProfile } from './use-account';

afterEach(() => jest.restoreAllMocks());

function setUp() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

it('shows the saved profile everywhere straight away', async () => {
  const { queryClient, wrapper } = setUp();
  queryClient.setQueryData(ME_QUERY_KEY, { id: 'u1', firstName: 'Ada' });
  jest.spyOn(api, 'request').mockResolvedValue({ user: { id: 'u1', firstName: 'Adaeze' } });
  const { result } = await renderHook(() => useUpdateProfile(), { wrapper });

  await act(() => result.current.mutateAsync({ firstName: 'Adaeze' }));

  expect(queryClient.getQueryData(ME_QUERY_KEY)).toMatchObject({ firstName: 'Adaeze' });
});

it('keeps the saved profile when saving fails', async () => {
  const { queryClient, wrapper } = setUp();
  queryClient.setQueryData(ME_QUERY_KEY, { id: 'u1', email: 'ada@mail.com' });
  jest.spyOn(api, 'request').mockRejectedValue(new ApiError(409, 'This email address already has an account.'));
  const { result } = await renderHook(() => useUpdateProfile(), { wrapper });

  await act(() => result.current.mutateAsync({ email: 'chioma@mail.com' }).catch(() => undefined));

  expect(queryClient.getQueryData(ME_QUERY_KEY)).toMatchObject({ email: 'ada@mail.com' });
});

it('saves the new token pair after the password changes, so this phone stays signed in', async () => {
  await saveTokens({ accessToken: 'a1', refreshToken: 'r1' });
  const { wrapper } = setUp();
  jest.spyOn(api, 'request').mockResolvedValue({ accessToken: 'a2', refreshToken: 'r2' });
  const { result } = await renderHook(() => useSetNewPassword(), { wrapper });

  await act(() => result.current.mutateAsync({ resetToken: 'reset-pass', password: 'NewPassword1' }));

  resetTokenCacheForTests();
  await expect(loadTokens()).resolves.toEqual({ accessToken: 'a2', refreshToken: 'r2' });
});

it('keeps the old tokens when the pass is refused', async () => {
  await saveTokens({ accessToken: 'a1', refreshToken: 'r1' });
  const { wrapper } = setUp();
  jest.spyOn(api, 'request').mockRejectedValue(new ApiError(401, 'Your code has expired. Request a new one.'));
  const { result } = await renderHook(() => useSetNewPassword(), { wrapper });

  await act(() => result.current.mutateAsync({ resetToken: 'used', password: 'NewPassword1' }).catch(() => undefined));

  resetTokenCacheForTests();
  await expect(loadTokens()).resolves.toEqual({ accessToken: 'a1', refreshToken: 'r1' });
});
