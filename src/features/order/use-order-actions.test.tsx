import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';

import { order, wallet } from '../../../test/order-fixtures';

import { useConfirmOrder, usePayNext, usePayOffer } from './use-order-actions';

afterEach(() => jest.restoreAllMocks());

function wrapper() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

const notEnough = new ApiError(409, { message: 'Not enough in your wallet.', shortfallAmount: 100 });
const bodies = (request: jest.SpyInstance) => request.mock.calls.map(([call]) => call.body);

it('tries the same payment again with the same clientId, so it is counted once', async () => {
  const request = jest
    .spyOn(api, 'request')
    .mockRejectedValueOnce(notEnough)
    .mockResolvedValueOnce({ order: order(), wallet: wallet() });
  const { result } = await renderHook(() => usePayOffer('c1'), { wrapper: wrapper() });

  await act(() => result.current.mutateAsync(2).catch(() => undefined));
  await act(() => result.current.mutateAsync(2));

  const [first, second] = bodies(request);
  expect(first).toEqual({ clientId: expect.any(String), count: 2 });
  expect(second.clientId).toBe(first.clientId);
});

it('makes a new clientId for another count, and after a payment went through', async () => {
  const request = jest
    .spyOn(api, 'request')
    .mockRejectedValueOnce(notEnough)
    .mockResolvedValue({ order: order(), wallet: wallet() });
  const { result } = await renderHook(() => usePayNext('ord1'), { wrapper: wrapper() });

  await act(() => result.current.mutateAsync(2).catch(() => undefined));
  await act(() => result.current.mutateAsync(1));
  await act(() => result.current.mutateAsync(1));

  const ids = bodies(request).map((body) => body.clientId);
  expect(new Set(ids).size).toBe(3);
  expect(request.mock.calls[1][0].path).toBe('/me/orders/ord1/payments');
});

it('starts over when the sheet closes (reset)', async () => {
  const request = jest.spyOn(api, 'request').mockRejectedValue(notEnough);
  const { result } = await renderHook(() => useConfirmOrder('ord1'), { wrapper: wrapper() });

  await act(() => result.current.mutateAsync().catch(() => undefined));
  await act(() => result.current.reset());
  await act(() => result.current.mutateAsync().catch(() => undefined));

  const [first, second] = bodies(request);
  expect(second.clientId).not.toBe(first.clientId);
  expect(request.mock.calls[0][0].path).toBe('/me/orders/ord1/confirm');
});
