import { useInfiniteQuery } from '@tanstack/react-query';

import { flattenPages, nextPageParam } from '@/features/post/use-my-posts';

import { chatKeys, fetchMessages } from './chat-api';

/** A chat's messages, 30 a page, newest first; older pages load as the user scrolls up. */
export function useMessages(id: string) {
  const query = useInfiniteQuery({
    queryKey: chatKeys.messages(id),
    queryFn: ({ pageParam }) => fetchMessages({ id, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
    enabled: id.length > 0,
  });
  return {
    ...query,
    messages: flattenPages(query.data, (page) => page.messages),
  };
}
