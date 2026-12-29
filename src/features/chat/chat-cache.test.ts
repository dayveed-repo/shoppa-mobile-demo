import { QueryClient, type InfiniteData } from '@tanstack/react-query';

import { conversation, conversationsPage, message, messagesPage } from '../../../test/chat-fixtures';

import { chatKeys, type ConversationsPage, type MessagesPage } from './chat-api';
import { addMessageToPages, applyNewMessage, applyRead, setOpenChat } from './chat-cache';

const infinite = <T>(...pages: T[]): InfiniteData<T> => ({ pages, pageParams: pages.map((_, i) => i + 1) });

function setup() {
  const queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  queryClient.setQueryData(
    chatKeys.list,
    infinite(
      conversationsPage([conversation('a'), conversation('b', { unreadCount: 2 })], { total: 3, totalPages: 2 }),
      conversationsPage([conversation('c')], { page: 2, total: 3, totalPages: 2 }),
    ),
  );
  queryClient.setQueryData(chatKeys.unread, { conversations: 1 });
  queryClient.setQueryData(chatKeys.messages('c'), infinite(messagesPage([message('m-old')])));
  return { queryClient, invalidate };
}

const list = (qc: QueryClient) =>
  qc
    .getQueryData<InfiniteData<ConversationsPage>>(chatKeys.list)!
    .pages.map((page) => page.conversations.map((c) => `${c.id}:${c.unreadCount}`));
const messages = (qc: QueryClient, id: string) =>
  qc.getQueryData<InfiniteData<MessagesPage>>(chatKeys.messages(id))!.pages[0].messages;

afterEach(() => setOpenChat(null));

describe('applyNewMessage', () => {
  it('adds the message, moves its chat to the top and counts it unread', () => {
    const { queryClient, invalidate } = setup();
    const incoming = message('m-new', {
      senderId: 'shopper-c',
      body: 'Is this the brand?',
      createdAt: '2026-12-29T11:00:00.000Z',
    });

    applyNewMessage(queryClient, { conversationId: 'c', message: incoming });

    expect(messages(queryClient, 'c').map((m) => m.id)).toEqual(['m-new', 'm-old']);
    expect(list(queryClient)).toEqual([['c:1', 'a:0', 'b:2'], []]);
    const top = queryClient.getQueryData<InfiniteData<ConversationsPage>>(chatKeys.list)!.pages[0].conversations[0];
    expect(top.lastMessage).toEqual({
      id: 'm-new',
      body: 'Is this the brand?',
      imageCount: 0,
      mine: false,
      createdAt: '2026-12-29T11:00:00.000Z',
    });
    expect(top.lastMessageAt).toBe('2026-12-29T11:00:00.000Z');
    // The chat had nothing unread, so one more chat now has.
    expect(queryClient.getQueryData(chatKeys.unread)).toEqual({ conversations: 2 });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('does not count a message in a chat that was already unread twice', () => {
    const { queryClient } = setup();
    applyNewMessage(queryClient, { conversationId: 'b', message: message('m-new') });
    expect(list(queryClient)[0]).toEqual(['b:3', 'a:0']);
    expect(queryClient.getQueryData(chatKeys.unread)).toEqual({ conversations: 1 });
  });

  it('does not count your own message or one in the open chat', () => {
    const { queryClient } = setup();
    applyNewMessage(queryClient, { conversationId: 'a', message: message('m1', { mine: true }) });
    setOpenChat('c');
    applyNewMessage(queryClient, { conversationId: 'c', message: message('m2') });

    expect(list(queryClient)[0]).toEqual(['c:0', 'a:0', 'b:2']);
    expect(queryClient.getQueryData(chatKeys.unread)).toEqual({ conversations: 1 });
  });

  it('refetches the list and the count for a chat that is not loaded', () => {
    const { queryClient, invalidate } = setup();
    applyNewMessage(queryClient, { conversationId: 'z', message: message('m1') });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: chatKeys.list });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: chatKeys.unread });
  });

  it('leaves chats it has not loaded alone', () => {
    const { queryClient } = setup();
    applyNewMessage(queryClient, { conversationId: 'a', message: message('m1') });
    expect(queryClient.getQueryData(chatKeys.messages('a'))).toBeUndefined();
  });
});

describe('addMessageToPages', () => {
  it('replaces your own faded copy by its send id, and ignores a repeat', () => {
    const faded = message('local-1', { clientId: 'k1', mine: true });
    const data = infinite(messagesPage([faded, message('m-old')], { total: 2 }));
    const saved = message('m-1', { clientId: 'k1', mine: true });

    const once = addMessageToPages(data, saved)!;
    expect(once.pages[0].messages.map((m) => m.id)).toEqual(['m-1', 'm-old']);
    expect(once.pages[0].total).toBe(2);

    const twice = addMessageToPages(once, saved)!;
    expect(twice.pages[0].messages.map((m) => m.id)).toEqual(['m-1', 'm-old']);
  });

  it("doesn't mistake the other person's message for yours with the same send id", () => {
    const data = infinite(messagesPage([message('local-1', { clientId: 'k1', mine: true })]));
    const theirs = message('m-2', { clientId: 'k1', mine: false });
    expect(addMessageToPages(data, theirs)!.pages[0].messages.map((m) => m.id)).toEqual(['m-2', 'local-1']);
  });
});

describe('applyRead', () => {
  it('turns your ticks purple when the other person reads', () => {
    const { queryClient } = setup();
    queryClient.setQueryData(
      chatKeys.messages('b'),
      infinite(
        messagesPage([message('mine', { senderId: 'me', mine: true }), message('theirs', { senderId: 'shopper-b' })]),
      ),
    );

    applyRead(queryClient, { conversationId: 'b', readerId: 'shopper-b', readAt: '2026-12-29T12:00:00.000Z' });

    expect(messages(queryClient, 'b').map((m) => [m.id, m.readAt])).toEqual([
      ['mine', '2026-12-29T12:00:00.000Z'],
      ['theirs', null],
    ]);
    // Their reading doesn't change your unread count.
    expect(list(queryClient)[0]).toEqual(['a:0', 'b:2']);
  });

  it('clears the chat and the tab dot when you read it', () => {
    const { queryClient } = setup();
    applyRead(queryClient, { conversationId: 'b', readerId: 'me', readAt: '2026-12-29T12:00:00.000Z' });
    expect(list(queryClient)[0]).toEqual(['a:0', 'b:0']);
    expect(queryClient.getQueryData(chatKeys.unread)).toEqual({ conversations: 0 });

    applyRead(queryClient, { conversationId: 'b', readerId: 'me', readAt: '2026-12-29T12:01:00.000Z' });
    expect(queryClient.getQueryData(chatKeys.unread)).toEqual({ conversations: 0 });
  });
});
