import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';

import { transaction, transactionsPage, wallet } from '../../../test/order-fixtures';

import { useTopUp, useWalletTransactions } from './use-wallet';
import { walletKeys } from './wallet-api';

afterEach(() => jest.restoreAllMocks());

function setUp() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

it('tops up once per amount, even when tried again after a failure, and shows the new balance', async () => {
  const { queryClient, wrapper } = setUp();
  const request = jest
    .spyOn(api, 'request')
    .mockRejectedValueOnce(new ApiError(503))
    .mockResolvedValueOnce({ transaction: transaction('t1'), wallet: wallet({ balanceAmount: 8_046_000 }) });
  const { result } = await renderHook(() => useTopUp(), { wrapper });

  await act(() => result.current.mutateAsync(20_000).catch(() => undefined));
  await act(() => result.current.mutateAsync(20_000));

  const [first, second] = request.mock.calls.map(([call]) => call.body as { clientId: string });
  expect(second.clientId).toBe(first.clientId);
  expect(queryClient.getQueryData(walletKeys.all)).toMatchObject({ balanceAmount: 8_046_000 });
});

it('lists the history across pages', async () => {
  const { wrapper } = setUp();
  jest
    .spyOn(api, 'request')
    .mockImplementation(async ({ path }) =>
      path.includes('page=1')
        ? transactionsPage([transaction('t1'), transaction('t2')], { total: 3, totalPages: 2 })
        : transactionsPage([transaction('t3')], { page: 2, total: 3, totalPages: 2 }),
    );
  const { result } = await renderHook(() => useWalletTransactions(), { wrapper });
  await waitFor(() => expect(result.current.transactions).toHaveLength(2));
  await act(() => result.current.fetchNextPage());
  expect(result.current.transactions.map((t) => t.id)).toEqual(['t1', 't2', 't3']);
  expect(result.current.hasNextPage).toBe(false);
});
