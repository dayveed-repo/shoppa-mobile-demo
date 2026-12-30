import type { QueryClient } from '@tanstack/react-query';

import { chatKeys, type ConversationDetail } from '@/features/chat/chat-api';
import { postKeys } from '@/features/post/post-api';
import { walletKeys } from '@/features/wallet/wallet-api';

import { orderKeys, type Order, type OrderResult } from './order-api';

/**
 * Writes an order into the chat it belongs to, with the offer's status as
 * the API sets it: paid means In progress, confirmed means Completed.
 */
function patchChat(queryClient: QueryClient, conversationId: string, order: Order) {
  queryClient.setQueryData<ConversationDetail>(chatKeys.detail(conversationId), (chat) =>
    chat
      ? {
          ...chat,
          order,
          offer: { ...chat.offer, status: order.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS' },
          post: { ...chat.post, status: order.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS' },
        }
      : chat,
  );
}

/** Everything else an order touches: other chats on the post (now declined), posts, offers, wallet history. */
function refreshAround(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: [...chatKeys.all, 'detail'] });
  void queryClient.invalidateQueries({ queryKey: postKeys.all });
}

/** After this phone paid or confirmed: the order, the chat, the new balance, then a refresh of the rest. */
export function applyOrderResult(queryClient: QueryClient, { order, wallet }: OrderResult) {
  queryClient.setQueryData(orderKeys.detail(order.id), order);
  if (order.conversationId) patchChat(queryClient, order.conversationId, order);
  queryClient.setQueryData(walletKeys.all, wallet);
  void queryClient.invalidateQueries({ queryKey: walletKeys.transactions });
  refreshAround(queryClient);
}

/**
 * `order:updated` from the socket, on either person's phone. The event has no
 * wallet (the shopper's changes when the buyer confirms), so the wallet is
 * fetched again.
 */
export function applyOrderEvent(
  queryClient: QueryClient,
  { conversationId, order }: { conversationId: string; order: Order },
) {
  queryClient.setQueryData(orderKeys.detail(order.id), order);
  patchChat(queryClient, conversationId, order);
  void queryClient.invalidateQueries({ queryKey: walletKeys.all });
  refreshAround(queryClient);
}
