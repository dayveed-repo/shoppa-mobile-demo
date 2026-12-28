import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';

import { fetchMyPosts, postKeys, type MyPostsPage, type PostFilter, type PostSummary } from './post-api';

/** The next page to ask for, or undefined after the last one. Works for any paged list. */
export function nextPageParam(last: { page: number; totalPages: number }): number | undefined {
  return last.page < last.totalPages ? last.page + 1 : undefined;
}

/**
 * Every loaded page as one list. A row can shift onto the next page when a new
 * one is added mid-scroll (page-number paging), so later copies are dropped.
 */
export function flattenPages<Page, Row extends { id: string }>(
  data: InfiniteData<Page> | undefined,
  rowsOf: (page: Page) => Row[],
): Row[] {
  if (!data) return [];
  const seen = new Set<string>();
  const rows: Row[] = [];
  for (const page of data.pages) {
    for (const row of rowsOf(page)) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      rows.push(row);
    }
  }
  return rows;
}

export const flattenPosts = (data: InfiniteData<MyPostsPage> | undefined): PostSummary[] =>
  flattenPages(data, (page) => page.posts);

/** The buyer's posts for one filter, 20 a page, loaded as they scroll. */
export function useMyPosts(filter: PostFilter) {
  const query = useInfiniteQuery({
    queryKey: postKeys.myList(filter),
    queryFn: ({ pageParam }) => fetchMyPosts({ filter, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
  });
  return {
    ...query,
    posts: flattenPosts(query.data),
    total: query.data?.pages[0]?.total ?? 0,
  };
}
