import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { api } from '@/lib/api';

import { offersPage, offerSummary } from '../../../test/post-fixtures';

import { usePostOffers } from './use-post-offers';

afterEach(() => jest.restoreAllMocks());

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

it('loads page 1, then the next, joined without repeats, with the total', async () => {
  const request = jest.spyOn(api, 'request').mockImplementation(async ({ path }) =>
    path.includes('page=1')
      ? offersPage([offerSummary('a'), offerSummary('b')], { total: 3, totalPages: 2, limit: 2 })
      : offersPage([offerSummary('b'), offerSummary('c')], { page: 2, total: 3, totalPages: 2, limit: 2 }),
  );

  const { result } = await renderHook(() => usePostOffers('p1'), { wrapper });
  await waitFor(() => expect(result.current.offers).toHaveLength(2));
  expect(result.current.total).toBe(3);

  await act(() => result.current.fetchNextPage());
  await waitFor(() => expect(result.current.offers.map((o) => o.id)).toEqual(['a', 'b', 'c']));
  expect(result.current.hasNextPage).toBe(false);
  expect(request.mock.calls.map(([call]) => call.path)).toEqual([
    '/me/posts/p1/offers?page=1&limit=20',
    '/me/posts/p1/offers?page=2&limit=20',
  ]);
});

it('waits for a post id', async () => {
  const request = jest.spyOn(api, 'request');
  const { result } = await renderHook(() => usePostOffers(''), { wrapper });
  expect(result.current.offers).toEqual([]);
  expect(request).not.toHaveBeenCalled();
});
