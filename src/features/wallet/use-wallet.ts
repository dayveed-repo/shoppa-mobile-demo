import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { flattenPages, nextPageParam } from '@/features/post/use-my-posts';
import { useRequestId } from '@/lib/use-request-id';

import { fetchTransactions, fetchWallet, topUpWallet, walletKeys, type WalletTransaction } from './wallet-api';

/** The user's wallet (GET /me/wallet). `enabled: false` skips it, e.g. for a shopper in a chat. */
export function useWallet({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: walletKeys.all, queryFn: fetchWallet, enabled });
}

/** The wallet's history, 20 a page, loaded as the user scrolls. */
export function useWalletTransactions() {
  const query = useInfiniteQuery({
    queryKey: walletKeys.transactions,
    queryFn: ({ pageParam }) => fetchTransactions({ page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
  });
  return {
    ...query,
    transactions: flattenPages<{ transactions: WalletTransaction[] }, WalletTransaction>(
      query.data,
      (page) => page.transactions,
    ),
  };
}

/**
 * Tops up with mock money. The `clientId` is made on the first press and
 * reused if the same amount is tried again after a failure, so the API adds it
 * once; `reset` (when the sheet closes) starts over.
 */
export function useTopUp() {
  const queryClient = useQueryClient();
  const requestId = useRequestId();
  const mutation = useMutation({
    mutationFn: (amount: number) => topUpWallet({ clientId: requestId.idFor({ amount }), amount }),
    onSuccess: ({ wallet }) => {
      requestId.reset();
      queryClient.setQueryData(walletKeys.all, wallet);
      void queryClient.invalidateQueries({ queryKey: walletKeys.transactions });
    },
  });
  return { ...mutation, reset: () => (requestId.reset(), mutation.reset()) };
}
