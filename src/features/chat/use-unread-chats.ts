import { useQuery } from '@tanstack/react-query';

import { chatKeys, fetchUnreadChats } from './chat-api';

/** True while any chat has unread messages (the Messages tab dot). Kept live by the socket. */
export function useHasUnreadChats(): boolean {
  const query = useQuery({
    queryKey: chatKeys.unread,
    queryFn: fetchUnreadChats,
  });
  return (query.data?.conversations ?? 0) > 0;
}
