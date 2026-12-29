import { useQuery } from '@tanstack/react-query';

import { chatKeys, fetchConversation } from './chat-api';

/** One chat's header: the other person, the offer and the post (GET /me/conversations/:id). */
export function useConversation(id: string) {
  return useQuery({
    queryKey: chatKeys.detail(id),
    queryFn: () => fetchConversation(id),
    enabled: id.length > 0,
  });
}
