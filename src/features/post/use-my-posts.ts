import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';

import { fetchMyPosts, postKeys, type MyPostsPage, type PostFilter, type PostSummary } from './post-api';

/** The next page to ask for, or undefined after the last one. */
export function nextPageParam(last: MyPostsPage): number | undefined {
  return last.page < last.totalPages ? last.page + 1 : undefined;
}

/**
 * Every loaded page as one list. A post can shift onto the next page when a
 * new one is made mid-scroll (page-number paging), so later copies are dropped.
 */
export function flattenPosts(data: InfiniteData<MyPostsPage> | undefined): PostSummary[] {
  if (!data) return [];
  const seen = new Set<string>();
  const posts: PostSummary[] = [];
  for (const page of data.pages) {
    for (const post of page.posts) {
      if (seen.has(post.id)) continue;
      seen.add(post.id);
      posts.push(post);
    }
  }
  return posts;
}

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
