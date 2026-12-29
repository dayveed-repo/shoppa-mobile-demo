import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import {
  chatKeys,
  type ChatMessage,
  type ConversationsPage,
  type ConversationSummary,
  type MessagesPage,
  type MessagesReadEvent,
  type NewMessageEvent,
} from './chat-api';

/**
 * Live chat updates written straight into the TanStack Query cache, so a
 * socket event never costs a refetch (prompts/06-messaging.md). Only what
 * isn't loaded yet is refetched.
 */

/** The chat on screen, if any: its new messages don't count as unread. */
let openChatId: string | null = null;

export function setOpenChat(id: string | null): void {
  openChatId = id;
}

export function getOpenChat(): string | null {
  return openChatId;
}

type Unread = { conversations: number };

const lastMessageOf = (message: ChatMessage): ConversationSummary['lastMessage'] => ({
  id: message.id,
  body: message.body,
  imageCount: message.images.length,
  mine: message.mine,
  createdAt: message.createdAt,
});

/** Adds a message to the newest page, replacing the sender's own faded copy (same `clientId`) or a repeat. */
export function addMessageToPages(
  data: InfiniteData<MessagesPage> | undefined,
  message: ChatMessage,
): InfiniteData<MessagesPage> | undefined {
  if (!data || data.pages.length === 0) return data;
  const isCopy = (m: ChatMessage) =>
    m.id === message.id || (message.clientId !== null && m.mine === message.mine && m.clientId === message.clientId);
  const already = data.pages.some((page) => page.messages.some(isCopy));
  const pages = data.pages.map((page, index) => {
    const kept = page.messages.filter((m) => !isCopy(m));
    return index === 0
      ? {
          ...page,
          messages: [message, ...kept],
          total: already ? page.total : page.total + 1,
        }
      : { ...page, messages: kept };
  });
  return { ...data, pages };
}

/**
 * `message:new`: the message joins its chat (if loaded), the chat moves to the
 * top of the list with its new last message, and it counts as unread unless
 * it's yours or the chat is open.
 */
export function applyNewMessage(queryClient: QueryClient, { conversationId, message }: NewMessageEvent): void {
  queryClient.setQueryData<InfiniteData<MessagesPage>>(chatKeys.messages(conversationId), (data) =>
    addMessageToPages(data, message),
  );

  const counts = !message.mine && openChatId !== conversationId;
  let found = false;
  let wasUnread = false;
  queryClient.setQueryData<InfiniteData<ConversationsPage>>(chatKeys.list, (data) => {
    if (!data || data.pages.length === 0) return data;
    let row: ConversationSummary | undefined;
    const pages = data.pages.map((page) => ({
      ...page,
      conversations: page.conversations.filter((c) => {
        if (c.id !== conversationId) return true;
        row = c;
        return false;
      }),
    }));
    if (!row) return data;
    found = true;
    wasUnread = row.unreadCount > 0;
    const moved: ConversationSummary = {
      ...row,
      lastMessage: lastMessageOf(message),
      lastMessageAt: message.createdAt,
      unreadCount: counts ? row.unreadCount + 1 : row.unreadCount,
    };
    pages[0] = {
      ...pages[0],
      conversations: [moved, ...pages[0].conversations],
    };
    return { ...data, pages };
  });

  // A chat that isn't loaded (a new one, or further down) comes in with a refetch.
  if (!found) void queryClient.invalidateQueries({ queryKey: chatKeys.list });
  if (counts) {
    if (found && !wasUnread) {
      queryClient.setQueryData<Unread>(chatKeys.unread, (data) =>
        data ? { conversations: data.conversations + 1 } : data,
      );
    } else if (!found) {
      void queryClient.invalidateQueries({ queryKey: chatKeys.unread });
    }
  }
}

/**
 * `messages:read` (or marking read on this phone): the reader's side of the
 * chat is read. Their partner's ticks turn purple; when the reader is the
 * user, the chat's unread count and the tab dot clear.
 */
export function applyRead(queryClient: QueryClient, { conversationId, readerId, readAt }: MessagesReadEvent): void {
  queryClient.setQueryData<InfiniteData<MessagesPage>>(chatKeys.messages(conversationId), (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            messages: page.messages.map((m) => (m.senderId !== readerId && !m.readAt ? { ...m, readAt } : m)),
          })),
        }
      : data,
  );

  let cleared = false;
  queryClient.setQueryData<InfiniteData<ConversationsPage>>(chatKeys.list, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            conversations: page.conversations.map((c) => {
              // The reader is the user when the chat's other person isn't the reader.
              if (c.id !== conversationId || c.other.id === readerId || c.unreadCount === 0) return c;
              cleared = true;
              return { ...c, unreadCount: 0 };
            }),
          })),
        }
      : data,
  );
  if (cleared) {
    queryClient.setQueryData<Unread>(chatKeys.unread, (data) =>
      data ? { conversations: Math.max(0, data.conversations - 1) } : data,
    );
  }
}
