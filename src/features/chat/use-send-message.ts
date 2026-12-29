import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useCallback } from 'react';

import { uuid } from '@/lib/uuid';

import { chatKeys, sendMessage, type ChatMessage, type MessageImage, type MessagesPage } from './chat-api';
import { addMessageToPages, applyNewMessage } from './chat-cache';

/**
 * Sends a message the way the mockup "Sending" shows: the bubble appears at
 * once, faded with a clock; it turns solid when the API has saved it (and the
 * socket's copy replaces nothing twice, matched by `clientId`). If it fails it
 * stays with "Not sent · Tap to retry", and a retry reuses the same
 * `clientId` so the API saves it only once.
 */
export function useSendMessage(conversationId: string, me: string | undefined) {
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation({
    mutationFn: (message: ChatMessage) =>
      sendMessage(conversationId, {
        clientId: message.clientId!,
        ...(message.body ? { body: message.body } : {}),
        ...(message.images.length ? { images: message.images } : {}),
      }),
  });

  const setStatus = useCallback(
    (clientId: string, status: ChatMessage['status']) =>
      queryClient.setQueryData<InfiniteData<MessagesPage>>(chatKeys.messages(conversationId), (data) =>
        data
          ? {
              ...data,
              pages: data.pages.map((page) => ({
                ...page,
                messages: page.messages.map((m) => (m.mine && m.clientId === clientId ? { ...m, status } : m)),
              })),
            }
          : data,
      ),
    [conversationId, queryClient],
  );

  const deliver = useCallback(
    async (local: ChatMessage) => {
      try {
        const saved = await mutateAsync(local);
        applyNewMessage(queryClient, { conversationId, message: saved });
      } catch {
        setStatus(local.clientId!, 'failed');
      }
    },
    [conversationId, mutateAsync, queryClient, setStatus],
  );

  const send = useCallback(
    ({ body, images }: { body: string; images: MessageImage[] }) => {
      const clientId = uuid();
      const local: ChatMessage = {
        id: `local-${clientId}`,
        clientId,
        senderId: me ?? '',
        mine: true,
        body: body.trim() || null,
        images,
        createdAt: new Date().toISOString(),
        readAt: null,
        status: 'sending',
      };
      queryClient.setQueryData<InfiniteData<MessagesPage>>(chatKeys.messages(conversationId), (data) =>
        addMessageToPages(data, local),
      );
      return deliver(local);
    },
    [conversationId, deliver, me, queryClient],
  );

  const retry = useCallback(
    (message: ChatMessage) => {
      if (!message.clientId) return;
      setStatus(message.clientId, 'sending');
      return deliver({ ...message, status: 'sending' });
    },
    [deliver, setStatus],
  );

  return { send, retry };
}
