import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { api } from '@/lib/api';

import type { MyPostsPage, PostSummary } from './post-api';
import { flattenPosts, nextPageParam, useMyPosts } from './use-my-posts';

const summary = (id: string): PostSummary => ({
  id,
  category: `Post ${id}`,
  budgetAmount: 5_000_000,
  currency: 'NGN',
  paymentType: 'FULL',
  deliveryAddress: 'National Theatre, Iganmu, Lagos',
  status: 'OPEN',
  itemCount: 2,
  createdAt: '2026-12-28T13:24:00.000Z',
});

const page = (n: number, ids: string[], totalPages = 2, total = 3): MyPostsPage => ({
  posts: ids.map(summary),
  page: n,
  limit: 2,
  total,
  totalPages,
});

afterEach(() => jest.restoreAllMocks());

describe('nextPageParam', () => {
  it('asks for the next page until the last one', () => {
    expect(nextPageParam(page(1, ['a', 'b']))).toBe(2);
    expect(nextPageParam(page(2, ['c']))).toBeUndefined();
    expect(nextPageParam(page(1, [], 0, 0))).toBeUndefined();
  });
});

describe('flattenPosts', () => {
  it('joins pages in order and drops a post that shifted onto the next page', () => {
    const data = { pages: [page(1, ['a', 'b']), page(2, ['b', 'c'])], pageParams: [1, 2] };
    expect(flattenPosts(data).map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });

  it('is empty before anything loads', () => {
    expect(flattenPosts(undefined)).toEqual([]);
  });
});

describe('useMyPosts', () => {
  function wrapper({ children }: { children: ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  it('loads page 1, then the next page on request, with the total', async () => {
    const request = jest
      .spyOn(api, 'request')
      .mockImplementation(async ({ path }) => (path.includes('page=1') ? page(1, ['a', 'b']) : page(2, ['c'])));

    const { result } = await renderHook(() => useMyPosts('OPEN'), { wrapper });
    await waitFor(() => expect(result.current.posts).toHaveLength(2));
    expect(result.current.total).toBe(3);
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.posts.map((p) => p.id)).toEqual(['a', 'b', 'c']));
    expect(result.current.hasNextPage).toBe(false);
    expect(request.mock.calls.map(([call]) => call.path)).toEqual([
      '/me/posts?page=1&limit=20&status=OPEN',
      '/me/posts?page=2&limit=20&status=OPEN',
    ]);
  });
});
