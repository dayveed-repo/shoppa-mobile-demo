import { useInfiniteQuery } from '@tanstack/react-query';

import { fetchPostOffers, postKeys } from './post-api';
import { flattenPages, nextPageParam } from './use-my-posts';

/** The offers on the buyer's post, 20 a page, newest first, loaded as they scroll. */
export function usePostOffers(postId: string) {
  const query = useInfiniteQuery({
    queryKey: postKeys.offers(postId),
    queryFn: ({ pageParam }) => fetchPostOffers({ postId, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
    enabled: postId.length > 0,
  });
  return {
    ...query,
    offers: flattenPages(query.data, (page) => page.offers),
    total: query.data?.pages[0]?.total ?? 0,
  };
}
