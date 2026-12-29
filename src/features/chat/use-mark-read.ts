import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { markChatRead } from './chat-api';
import { applyRead } from './chat-cache';

/**
 * Marks the other person's messages read while the chat is on screen: when it
 * opens and again for each message that arrives. The list's count and the tab
 * dot clear straight away; the other person's ticks turn purple over the
 * socket. A failed try is left for the next arrival or visit.
 */
export function useMarkRead({
  conversationId,
  me,
  newestUnreadId,
  active,
}: {
  conversationId: string;
  me: string | undefined;
  /** The newest message from the other person that isn't read yet. */
  newestUnreadId: string | undefined;
  /** The chat is on screen and the app is in front. */
  active: boolean;
}) {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: () => markChatRead(conversationId),
    onSuccess: (result) => {
      if (!me) return;
      applyRead(queryClient, { conversationId, readerId: me, readAt: result.readAt ?? new Date().toISOString() });
    },
  });
  const lastMarked = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!active || !me || !newestUnreadId || lastMarked.current === newestUnreadId) return;
    lastMarked.current = newestUnreadId;
    mutate();
  }, [active, me, newestUnreadId, mutate]);
}
