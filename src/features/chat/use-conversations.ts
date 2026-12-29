import { useInfiniteQuery } from '@tanstack/react-query';

import { flattenPages, nextPageParam } from '@/features/post/use-my-posts';

import { chatKeys, fetchConversations } from './chat-api';

/** The user's chats, 20 a page, latest message first, loaded as they scroll. */
export function useConversations() {
  const query = useInfiniteQuery({
    queryKey: chatKeys.list,
    queryFn: ({ pageParam }) => fetchConversations({ page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
  });
  return {
    ...query,
    conversations: flattenPages(query.data, (page) => page.conversations),
  };
}
