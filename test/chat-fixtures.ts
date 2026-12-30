// Test data in the shapes the chat API returns (src/features/chat/chat-api.ts).
import type {
  ChatMessage,
  ConversationDetail,
  ConversationSummary,
  ConversationsPage,
  MessagesPage,
} from '../src/features/chat/chat-api';

import { fullPost } from './post-fixtures';

export function conversation(id: string, overrides: Partial<ConversationSummary> = {}): ConversationSummary {
  return {
    id,
    post: { id: `post-${id}`, category: 'Grocery (food stuffs)' },
    other: { id: `shopper-${id}`, name: 'Adamu G.', avatarUrl: null },
    role: 'BUYER',
    lastMessage: {
      id: `m-${id}`,
      body: 'I can get all of these today.',
      imageCount: 0,
      mine: false,
      createdAt: '2026-12-29T10:00:00.000Z',
    },
    unreadCount: 0,
    lastMessageAt: '2026-12-29T10:00:00.000Z',
    ...overrides,
  };
}

export function conversationsPage(
  conversations: ConversationSummary[],
  paging: Partial<Omit<ConversationsPage, 'conversations'>> = {},
): ConversationsPage {
  return { conversations, page: 1, limit: 20, total: conversations.length, totalPages: 1, ...paging };
}

export function message(id: string, overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id,
    clientId: null,
    senderId: 'shopper-1',
    mine: false,
    body: 'Hello',
    images: [],
    createdAt: '2026-12-29T10:00:00.000Z',
    readAt: null,
    ...overrides,
  };
}

export function messagesPage(
  messages: ChatMessage[],
  paging: Partial<Omit<MessagesPage, 'messages'>> = {},
): MessagesPage {
  return { messages, page: 1, limit: 30, total: messages.length, totalPages: 1, ...paging };
}

/** GET /me/conversations/:id for the buyer (user u1) chatting with Adamu about post p1. */
export function conversationDetail(overrides: Partial<ConversationDetail> = {}): ConversationDetail {
  return {
    id: 'c1',
    role: 'BUYER',
    other: { id: 'shopper-1', name: 'Adamu G.', avatarUrl: null },
    offer: { id: 'o1', priceAmount: 4_850_000, currency: 'NGN', status: 'PENDING' },
    order: null,
    post: fullPost(),
    ...overrides,
  };
}
