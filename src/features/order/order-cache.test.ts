import { QueryClient } from '@tanstack/react-query';

import { chatKeys, type ConversationDetail } from '@/features/chat/chat-api';
import { postKeys } from '@/features/post/post-api';
import { walletKeys } from '@/features/wallet/wallet-api';

import { conversationDetail } from '../../../test/chat-fixtures';
import { completedOrder, order, wallet } from '../../../test/order-fixtures';

import { orderKeys } from './order-api';
import { applyOrderEvent, applyOrderResult } from './order-cache';

function setUp() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(chatKeys.detail('c1'), conversationDetail());
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const invalidated = () => invalidate.mock.calls.map(([filters]) => filters?.queryKey);
  return { queryClient, invalidated };
}

it('after paying: the order goes on the chat, the offer and post are in progress, the new balance is shown', () => {
  const { queryClient, invalidated } = setUp();
  applyOrderResult(queryClient, { order: order(), wallet: wallet({ balanceAmount: 4_379_334 }) });

  const chat = queryClient.getQueryData<ConversationDetail>(chatKeys.detail('c1'))!;
  expect(chat.order?.id).toBe('ord1');
  expect(chat.offer.status).toBe('IN_PROGRESS');
  expect(chat.post.status).toBe('IN_PROGRESS');
  expect(queryClient.getQueryData(walletKeys.all)).toMatchObject({ balanceAmount: 4_379_334 });
  expect(queryClient.getQueryData(orderKeys.detail('ord1'))).toMatchObject({ id: 'ord1' });
  // Other chats on the post were declined, and the posts lists moved it.
  expect(invalidated()).toEqual(
    expect.arrayContaining([walletKeys.transactions, [...chatKeys.all, 'detail'], postKeys.all]),
  );
});

it('after confirming: everything is completed', () => {
  const { queryClient } = setUp();
  applyOrderResult(queryClient, { order: completedOrder(), wallet: wallet() });
  const chat = queryClient.getQueryData<ConversationDetail>(chatKeys.detail('c1'))!;
  expect(chat.offer.status).toBe('COMPLETED');
  expect(chat.post.status).toBe('COMPLETED');
});

it('on order:updated, fetches the wallet again (the event carries no wallet)', () => {
  const { queryClient, invalidated } = setUp();
  applyOrderEvent(queryClient, { conversationId: 'c1', order: completedOrder() });
  expect(queryClient.getQueryData<ConversationDetail>(chatKeys.detail('c1'))!.order?.status).toBe('COMPLETED');
  expect(invalidated()).toEqual(expect.arrayContaining([walletKeys.all, postKeys.all]));
});

it('leaves a chat that isn’t loaded alone', () => {
  const queryClient = new QueryClient();
  applyOrderEvent(queryClient, { conversationId: 'c9', order: order({ conversationId: 'c9' }) });
  expect(queryClient.getQueryData(chatKeys.detail('c9'))).toBeUndefined();
});
