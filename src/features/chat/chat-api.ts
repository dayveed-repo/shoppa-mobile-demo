import { File } from 'expo-file-system';

import type { Order } from '@/features/order/order-api';
import type { Currency } from '@/features/post/money';
import type { OfferStatus, Post } from '@/features/post/post-api';
import { api } from '@/lib/api';
import type { ImageFile } from '@/lib/pick-image';

/** Which side of the chat the signed-in user is on. */
export type ChatRole = 'BUYER' | 'SHOPPER';

/** The other person: short name ("Adamu G.") and photo only. */
export type ChatPerson = { id: string; name: string; avatarUrl: string | null };

/** One row of GET /me/conversations (backend `toConversationSummary`). */
export type ConversationSummary = {
  id: string;
  post: { id: string; category: string };
  other: ChatPerson;
  role: ChatRole;
  lastMessage: {
    id: string;
    body: string | null;
    imageCount: number;
    mine: boolean;
    createdAt: string;
  } | null;
  /** The other person's messages the user hasn't read. */
  unreadCount: number;
  lastMessageAt: string;
};

export type ConversationsPage = {
  conversations: ConversationSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** GET /me/conversations/:id: the chat header and its post in full. */
export type ConversationDetail = {
  id: string;
  role: ChatRole;
  other: ChatPerson;
  offer: {
    id: string;
    priceAmount: number;
    currency: Currency;
    status: OfferStatus;
  };
  /** Null until the buyer pays the offer. */
  order: Order | null;
  post: Post;
};

export type MessageImage = { url: string; width: number; height: number };

/** One chat message (backend `toMessageResponse`), `mine` set for this user. */
export type ChatMessage = {
  id: string;
  clientId: string | null;
  senderId: string;
  mine: boolean;
  body: string | null;
  images: MessageImage[];
  createdAt: string;
  /** When the other person read it; null while unread. */
  readAt: string | null;
  /** On this phone only, for your own message until the API has saved it. */
  status?: 'sending' | 'failed';
};

export type MessagesPage = {
  messages: ChatMessage[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** Socket events (backend ChatEventsService). */
export type NewMessageEvent = { conversationId: string; message: ChatMessage };
export type MessagesReadEvent = {
  conversationId: string;
  readerId: string;
  readAt: string;
};

export const CONVERSATIONS_PAGE_SIZE = 20;
export const MESSAGES_PAGE_SIZE = 30;

/** Everything about chat is cached under ['chats'], so one invalidation refreshes it all. */
export const chatKeys = {
  all: ['chats'] as const,
  list: ['chats', 'list'] as const,
  unread: ['chats', 'unread'] as const,
  detail: (id: string) => ['chats', 'detail', id] as const,
  messages: (id: string) => ['chats', 'messages', id] as const,
};

const chatPath = (id: string) => `/me/conversations/${encodeURIComponent(id)}`;

/** One page of the user's chats (GET /me/conversations), latest message first. */
export function fetchConversations({ page, limit = CONVERSATIONS_PAGE_SIZE }: { page: number; limit?: number }) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return api.request<ConversationsPage>({
    path: `/me/conversations?${query.toString()}`,
  });
}

/** How many chats have unread messages (GET /me/conversations/unread), for the tab dot. */
export function fetchUnreadChats() {
  return api.request<{ conversations: number }>({
    path: '/me/conversations/unread',
  });
}

/** One chat with its offer and post (GET /me/conversations/:id). */
export function fetchConversation(id: string) {
  return api.request<{ conversation: ConversationDetail }>({ path: chatPath(id) }).then((res) => res.conversation);
}

/** One page of a chat's messages (GET /me/conversations/:id/messages), newest first. */
export function fetchMessages({ id, page, limit = MESSAGES_PAGE_SIZE }: { id: string; page: number; limit?: number }) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return api.request<MessagesPage>({
    path: `${chatPath(id)}/messages?${query.toString()}`,
  });
}

export type SendMessageBody = {
  clientId: string;
  body?: string;
  images?: MessageImage[];
};

/** Sends a message (POST …/messages). A repeated `clientId` answers with the first copy. */
export function sendMessage(id: string, body: SendMessageBody) {
  return api
    .request<{ message: ChatMessage }>({
      method: 'POST',
      path: `${chatPath(id)}/messages`,
      body,
    })
    .then((res) => res.message);
}

/** Marks the other person's messages read (POST …/read). */
export function markChatRead(id: string) {
  return api.request<{ read: number; readAt: string | null }>({
    method: 'POST',
    path: `${chatPath(id)}/read`,
  });
}

/** Uploads one chat photo as soon as it's picked (POST /uploads/message-image). */
export function uploadMessageImage(photo: ImageFile) {
  const form = new FormData();
  form.append('image', new File(photo.uri) as unknown as Blob);
  return api.request<MessageImage>({
    method: 'POST',
    path: '/uploads/message-image',
    body: form,
    timeoutMs: 60_000, // photo upload
  });
}
