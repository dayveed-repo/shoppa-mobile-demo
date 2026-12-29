import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import * as socketIo from 'socket.io-client';

import type { ApiRequest } from '@/lib/api';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { conversation, conversationsPage, message } from '../../../../../test/chat-fixtures';

type FakeSocket = { __emit: (event: string, ...args: unknown[]) => void };
const sockets = socketIo as unknown as { __sockets: FakeSocket[]; __reset: () => void };
/** Plays the server. The provider may remount while the app settles; closed sockets have no listeners left. */
const serverSends = (event: string, payload: unknown) => sockets.__sockets.forEach((s) => s.__emit(event, payload));

afterEach(() => jest.restoreAllMocks());
beforeEach(() => sockets.__reset());

const chatPaths = (request: jest.SpyInstance<Promise<unknown>, [ApiRequest]>) =>
  request.mock.calls.map(([call]) => call.path).filter((path) => path.startsWith('/me/conversations?'));

async function openMessages(list: (request: ApiRequest) => unknown, unread = 0) {
  const request = stubApi({
    '/users/me': () => ({ user }),
    '/me/conversations': list,
    '/me/conversations/unread': () => ({ conversations: unread }),
  });
  await renderAuthApp({ signedIn: true, initialUrl: '/messages' });
  await screen.findByRole('header', { name: 'Messages' });
  return request;
}

const rowIds = () => screen.getAllByTestId(/^chat-row-/).map((row) => row.props.testID);

it('lists chats with the name, category, preview and unread dot', async () => {
  await openMessages(() =>
    conversationsPage([
      conversation('a', { unreadCount: 1 }),
      conversation('b', {
        other: { id: 's2', name: 'Chioma N.', avatarUrl: null },
        post: { id: 'p2', category: 'Electronics' },
        lastMessage: { id: 'm2', body: null, imageCount: 1, mine: true, createdAt: '2026-12-29T09:00:00.000Z' },
      }),
    ]),
  );

  const first = await screen.findByTestId('chat-row-a');
  expect(within(first).getByText('Adamu G.')).toBeOnTheScreen();
  expect(within(first).getByTestId('chat-unread-a')).toBeOnTheScreen();
  const second = screen.getByTestId('chat-row-b');
  expect(within(second).getByText('Electronics')).toBeOnTheScreen();
  expect(within(second).getByText('Me: Photo')).toBeOnTheScreen();
  expect(within(second).queryByTestId('chat-unread-b')).toBeNull();
});

it('shows the empty state when there are no chats', async () => {
  await openMessages(() => conversationsPage([]));
  expect(await screen.findByText('No messages yet')).toBeOnTheScreen();
  expect(screen.getByText("When a shopper makes an offer on your list, you'll chat here.")).toBeOnTheScreen();
});

it('explains a failed load and tries again', async () => {
  let calls = 0;
  await openMessages(() => {
    calls += 1;
    if (calls === 1) throw apiError(500, 'Server error');
    return conversationsPage([conversation('a')]);
  });
  expect(await screen.findByText('We couldn’t load your messages')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByTestId('chat-row-a')).toBeOnTheScreen();
});

it('loads the next page near the end of the list', async () => {
  const request = await openMessages(({ path }) =>
    path.includes('page=2')
      ? conversationsPage([conversation('c')], { page: 2, total: 3, totalPages: 2 })
      : conversationsPage([conversation('a'), conversation('b')], { total: 3, totalPages: 2 }),
  );
  await screen.findByTestId('chat-row-a');
  await act(() => fireEvent(screen.getByTestId('chats-list'), 'onEndReached'));

  expect(await screen.findByTestId('chat-row-c')).toBeOnTheScreen();
  expect(chatPaths(request)).toEqual(['/me/conversations?page=1&limit=20', '/me/conversations?page=2&limit=20']);
});

it('moves a chat to the top with its new message as it arrives, and lights the tab dot', async () => {
  await openMessages(() => conversationsPage([conversation('a'), conversation('b')]));
  await screen.findByTestId('chat-row-b');
  expect(rowIds()).toEqual(['chat-row-a', 'chat-row-b']);
  expect(screen.queryByTestId('tab-dot-messages')).toBeNull();

  await act(async () =>
    serverSends('message:new', {
      conversationId: 'b',
      message: message('m-new', {
        senderId: 'shopper-b',
        body: 'Found the rice.',
        createdAt: new Date().toISOString(),
      }),
    }),
  );

  // The query cache tells the screen a tick later.
  await waitFor(() => expect(rowIds()).toEqual(['chat-row-b', 'chat-row-a']));
  const top = screen.getByTestId('chat-row-b');
  expect(within(top).getByText('Found the rice.')).toBeOnTheScreen();
  expect(within(top).getByText('now')).toBeOnTheScreen();
  expect(within(top).getByTestId('chat-unread-b')).toBeOnTheScreen();
  expect(screen.getByTestId('tab-dot-messages')).toBeOnTheScreen();
});

it('shows the tab dot from the unread count, and clears it when the chats are read', async () => {
  await openMessages(() => conversationsPage([conversation('a', { unreadCount: 1 })]), 1);
  expect(await screen.findByTestId('tab-dot-messages')).toBeOnTheScreen();
  expect(screen.getByTestId('tab-messages').props.accessibilityLabel).toBe('Messages, unread');

  await act(async () =>
    serverSends('messages:read', { conversationId: 'a', readerId: user.id, readAt: new Date().toISOString() }),
  );
  await waitFor(() => expect(screen.queryByTestId('tab-dot-messages')).toBeNull());
  expect(screen.queryByTestId('chat-unread-a')).toBeNull();
});

it('says chat is coming soon when a row is tapped (until the chat screen exists)', async () => {
  await openMessages(() => conversationsPage([conversation('a')]));
  await fireEvent.press(await screen.findByTestId('chat-row-a'));
  expect(await screen.findByText('Chat is coming soon')).toBeOnTheScreen();
});
