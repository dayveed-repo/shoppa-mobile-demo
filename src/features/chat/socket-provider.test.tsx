import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query';
import { act, render } from '@testing-library/react-native';
import { AppState, Text } from 'react-native';
import * as socketIo from 'socket.io-client';

import { conversation, conversationDetail, conversationsPage, message } from '../../../test/chat-fixtures';
import { order } from '../../../test/order-fixtures';

import { chatKeys, type ConversationDetail, type ConversationsPage } from './chat-api';
import { SocketProvider } from './socket-provider';

type FakeSocket = {
  connect: jest.Mock;
  disconnect: jest.Mock;
  __emit: (event: string, ...args: unknown[]) => void;
};
const mock = socketIo as unknown as { __sockets: FakeSocket[]; __reset: () => void };

let appStateListener: (state: string) => void = () => {};
beforeEach(() => {
  mock.__reset();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: string) => void;
    return { remove: jest.fn() } as never;
  });
});
afterEach(() => jest.restoreAllMocks());

async function renderProvider() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(chatKeys.list, {
    pages: [conversationsPage([conversation('a'), conversation('b')])],
    pageParams: [1],
  });
  const view = await render(
    <QueryClientProvider client={queryClient}>
      <SocketProvider>
        <Text>App</Text>
      </SocketProvider>
    </QueryClientProvider>,
  );
  return { ...view, queryClient, socket: mock.__sockets[0] };
}

it('connects while mounted and closes on unmount (sign out)', async () => {
  const { socket, unmount } = await renderProvider();
  expect(socket.connect).toHaveBeenCalledTimes(1);
  await unmount();
  expect(socket.disconnect).toHaveBeenCalled();
});

it('writes a new message into the cache', async () => {
  const { socket, queryClient } = await renderProvider();
  await act(() => socket.__emit('message:new', { conversationId: 'b', message: message('m-new') }));
  const rows = queryClient.getQueryData<InfiniteData<ConversationsPage>>(chatKeys.list)!.pages[0].conversations;
  expect(rows.map((c) => c.id)).toEqual(['b', 'a']);
});

it('puts an order update on its chat', async () => {
  const { socket, queryClient } = await renderProvider();
  queryClient.setQueryData(chatKeys.detail('c1'), conversationDetail());
  await act(() => socket.__emit('order:updated', { conversationId: 'c1', order: order() }));
  const chat = queryClient.getQueryData<ConversationDetail>(chatKeys.detail('c1'))!;
  expect(chat.order?.id).toBe('ord1');
  expect(chat.offer.status).toBe('IN_PROGRESS');
});

it('disconnects in the background and reloads chats after reconnecting', async () => {
  const { socket, queryClient } = await renderProvider();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  socket.__emit('connect');

  await act(() => appStateListener('background'));
  expect(socket.disconnect).toHaveBeenCalledTimes(1);
  await act(() => appStateListener('active'));
  expect(socket.connect).toHaveBeenCalledTimes(2);
  socket.__emit('connect');
  expect(invalidate).toHaveBeenCalledWith({ queryKey: chatKeys.all });
});

it("stays connected through iOS's brief inactive state", async () => {
  const { socket } = await renderProvider();
  await act(() => appStateListener('inactive'));
  expect(socket.disconnect).not.toHaveBeenCalled();
});
