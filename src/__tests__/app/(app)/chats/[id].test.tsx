import * as ImagePicker from 'expo-image-picker';
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import * as socketIo from 'socket.io-client';

import type { ApiRequest } from '@/lib/api';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { conversationDetail, conversationsPage, message, messagesPage } from '../../../../../test/chat-fixtures';
import { wallet } from '../../../../../test/order-fixtures';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
const launch = ImagePicker.launchImageLibraryAsync as jest.Mock;

type FakeSocket = { __emit: (event: string, ...args: unknown[]) => void };
const sockets = socketIo as unknown as { __sockets: FakeSocket[]; __reset: () => void };
const serverSends = (event: string, payload: unknown) => sockets.__sockets.forEach((s) => s.__emit(event, payload));

afterEach(() => jest.restoreAllMocks());
beforeEach(() => {
  sockets.__reset();
  launch.mockReset();
});

const today = (hour: number, minute = 0) => {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

type Handlers = Record<string, (request: ApiRequest) => unknown>;

async function openChat(handlers: Handlers = {}) {
  const request = stubApi({
    '/users/me': () => ({ user }),
    '/me/conversations': () => conversationsPage([]),
    '/me/conversations/unread': () => ({ conversations: 0 }),
    '/me/conversations/c1': () => ({ conversation: conversationDetail() }),
    '/me/conversations/c1/messages': () =>
      messagesPage([message('m2', { mine: true, senderId: user.id, body: 'Yes please.', createdAt: today(0, 2) })]),
    '/me/conversations/c1/read': () => ({ read: 0, readAt: null }),
    '/me/wallet': () => ({ wallet: wallet() }),
    ...handlers,
  });
  await renderAuthApp({ signedIn: true, initialUrl: '/chats/c1' });
  return request;
}

const calls = (request: jest.SpyInstance<Promise<unknown>, [ApiRequest]>, path: string) =>
  request.mock.calls.map(([call]) => call).filter((call) => call.path.split('?')[0] === path);

describe('header', () => {
  it("shows the shopper, the post's category and budget, and both pills for the buyer", async () => {
    await openChat();
    expect(await screen.findByRole('header', { name: 'Adamu G.' })).toBeOnTheScreen();
    expect(screen.getByText('Grocery (food stuffs)')).toBeOnTheScreen();
    expect(screen.getByTestId('chat-budget')).toHaveTextContent('₦50,000');
    expect(screen.getByTestId('chat-view-details')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('chat-make-payment'));
    const sheet = within(await screen.findByTestId('pay-sheet'));
    await fireEvent.press(sheet.getByLabelText('Close'));
    await fireEvent.press(screen.getByTestId('chat-more'));
    expect(await screen.findByText('More options are coming soon')).toBeOnTheScreen();
  });

  it('shows only "View details" to the shopper', async () => {
    await openChat({
      '/me/conversations/c1': () => ({
        conversation: conversationDetail({ role: 'SHOPPER', other: { id: 'u9', name: 'Ada O.', avatarUrl: null } }),
      }),
    });
    expect(await screen.findByRole('header', { name: 'Ada O.' })).toBeOnTheScreen();
    expect(screen.queryByTestId('chat-make-payment')).toBeNull();
    expect(screen.getByLabelText('Message to Ada')).toBeOnTheScreen();
  });

  it("opens the post's full details in the sheet", async () => {
    await openChat();
    await fireEvent.press(await screen.findByTestId('chat-view-details'));
    const sheet = await screen.findByTestId('full-details-sheet');
    expect(within(sheet).getByText('Help me blend the pepper all together.')).toBeOnTheScreen();
    expect(within(sheet).getByTestId('sheet-item-Tomatoes')).toBeOnTheScreen();
  });

  it('says the chat was not found on a 404', async () => {
    await openChat({
      '/me/conversations/c1': () => {
        throw apiError(404, 'Conversation not found.');
      },
    });
    expect(await screen.findByText('Chat not found')).toBeOnTheScreen();
  });
});

describe('messages', () => {
  it('shows a day label above the first message of each day', async () => {
    await openChat({
      '/me/conversations/c1/messages': () =>
        messagesPage([
          message('m3', { body: 'Is this the brand?', createdAt: today(0, 5) }),
          message('m2', {
            mine: true,
            senderId: user.id,
            body: 'Start with the rice.',
            createdAt: '2026-12-01T10:00:00.000Z',
            readAt: today(0, 1),
          }),
          message('m1', { body: 'I can get these today.', createdAt: '2026-12-01T09:00:00.000Z' }),
        ]),
    });
    expect(await screen.findByText('Is this the brand?')).toBeOnTheScreen();
    expect(screen.getByText('Today')).toBeOnTheScreen();
    expect(screen.getAllByText('1 Dec 2026')).toHaveLength(1);
    expect(
      within(screen.getByTestId('message-m2')).getByLabelText('Read', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it('loads older messages when scrolled to the top', async () => {
    const request = await openChat({
      '/me/conversations/c1/messages': ({ path }) =>
        path.includes('page=2')
          ? messagesPage([message('m0', { body: 'Hello there', createdAt: today(0, 1) })], {
              page: 2,
              total: 2,
              totalPages: 2,
            })
          : messagesPage([message('m1', { body: 'Newest', createdAt: today(0, 3) })], { total: 2, totalPages: 2 }),
    });
    await screen.findByText('Newest');
    await act(() => fireEvent(screen.getByTestId('messages-list'), 'onEndReached'));
    expect(await screen.findByText('Hello there')).toBeOnTheScreen();
    expect(calls(request, '/me/conversations/c1/messages').map((c) => c.path)).toEqual([
      '/me/conversations/c1/messages?page=1&limit=30',
      '/me/conversations/c1/messages?page=2&limit=30',
    ]);
  });

  it("marks the shopper's messages read on open, and again when one arrives", async () => {
    const request = await openChat({
      '/me/conversations/c1/messages': () => messagesPage([message('m1', { body: 'Hi', createdAt: today(0, 1) })]),
      '/me/conversations/c1/read': () => ({ read: 1, readAt: new Date().toISOString() }),
    });
    await screen.findByText('Hi');
    await waitFor(() => expect(calls(request, '/me/conversations/c1/read')).toHaveLength(1));
    expect(calls(request, '/me/conversations/c1/read')[0].method).toBe('POST');

    await act(async () =>
      serverSends('message:new', {
        conversationId: 'c1',
        message: message('m9', { body: 'Found the rice.', createdAt: new Date().toISOString() }),
      }),
    );
    expect(await screen.findByText('Found the rice.')).toBeOnTheScreen();
    await waitFor(() => expect(calls(request, '/me/conversations/c1/read')).toHaveLength(2));
  });

  it('does not mark read when nothing is unread, and turns your ticks purple when they read', async () => {
    const request = await openChat();
    await screen.findByText('Yes please.');
    expect(calls(request, '/me/conversations/c1/read')).toHaveLength(0);
    expect(
      within(screen.getByTestId('message-m2')).getByLabelText('Sent', { includeHiddenElements: true }),
    ).toBeOnTheScreen();

    await act(async () =>
      serverSends('messages:read', { conversationId: 'c1', readerId: 'shopper-1', readAt: new Date().toISOString() }),
    );
    await waitFor(() =>
      expect(
        within(screen.getByTestId('message-m2')).getByLabelText('Read', { includeHiddenElements: true }),
      ).toBeOnTheScreen(),
    );
  });
});

describe('sending', () => {
  const send = async (text: string) => {
    await fireEvent.changeText(await screen.findByTestId('message-input'), text);
    await fireEvent.press(screen.getByTestId('send'));
  };
  const deferred = () => {
    let resolve!: (value: unknown) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };

  it('keeps Send off until there is something to send', async () => {
    await openChat();
    expect(await screen.findByTestId('send')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('message-input'), '   ');
    expect(screen.getByTestId('send')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('message-input'), 'Hi');
    expect(screen.getByTestId('send')).toBeEnabled();
  });

  it('shows the message faded with a clock at once, then sent', async () => {
    const reply = deferred();
    const request = await openChat({
      '/me/conversations/c1/messages': (req) => (req.method === 'POST' ? reply.promise : messagesPage([])),
    });
    await send('  Two tins of tomato paste  ');

    expect(await screen.findByText('Two tins of tomato paste')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sending', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByTestId('message-input').props.value).toBe('');

    const post = calls(request, '/me/conversations/c1/messages').find((c) => c.method === 'POST')!;
    const body = post.body as { clientId: string; body: string };
    expect(body.body).toBe('Two tins of tomato paste');
    expect(body.clientId).toMatch(/^[0-9a-f-]{36}$/);

    await act(async () =>
      reply.resolve({
        message: message('m10', {
          clientId: body.clientId,
          mine: true,
          senderId: user.id,
          body: body.body,
          createdAt: new Date().toISOString(),
        }),
      }),
    );
    await waitFor(() => expect(screen.getByLabelText('Sent', { includeHiddenElements: true })).toBeOnTheScreen());
    expect(screen.queryByLabelText('Sending', { includeHiddenElements: true })).toBeNull();
    expect(screen.getAllByText('Two tins of tomato paste')).toHaveLength(1);
  });

  it('shows "Not sent" when sending fails, and a retry sends the same message again', async () => {
    let attempts = 0;
    const request = await openChat({
      '/me/conversations/c1/messages': (req) => {
        if (req.method !== 'POST') return messagesPage([]);
        attempts += 1;
        if (attempts === 1) throw apiError(400, 'Something is wrong.');
        const body = req.body as { clientId: string; body: string };
        return {
          message: message('m11', {
            clientId: body.clientId,
            mine: true,
            senderId: user.id,
            body: body.body,
            createdAt: new Date().toISOString(),
          }),
        };
      },
    });
    await send('And a bag of onions.');
    expect(await screen.findByText('Not sent · Tap to retry')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Not sent. Tap to retry'));
    await waitFor(() => expect(screen.queryByText('Not sent · Tap to retry')).toBeNull());
    const posts = calls(request, '/me/conversations/c1/messages').filter((c) => c.method === 'POST');
    expect(posts).toHaveLength(2);
    expect((posts[1].body as { clientId: string }).clientId).toBe((posts[0].body as { clientId: string }).clientId);
    expect(screen.getByLabelText('Sent', { includeHiddenElements: true })).toBeOnTheScreen();
  });
});

describe('photos', () => {
  const asset = (n: number) => ({
    uri: `file:///p${n}.jpg`,
    mimeType: 'image/jpeg',
    fileName: `p${n}.jpg`,
    fileSize: 1000,
  });

  it('uploads picked photos at once and sends them with the caption', async () => {
    launch.mockResolvedValue({ canceled: false, assets: [asset(1), asset(2)] });
    let uploads = 0;
    const request = await openChat({
      '/me/conversations/c1/messages': (req) => {
        if (req.method !== 'POST') return messagesPage([]);
        const body = req.body as {
          clientId: string;
          body: string;
          images: { url: string; width: number; height: number }[];
        };
        return {
          message: message('m12', { ...body, mine: true, senderId: user.id, createdAt: new Date().toISOString() }),
        };
      },
      '/uploads/message-image': () => {
        uploads += 1;
        return {
          url: `https://res.cloudinary.com/demo/image/upload/shoppa/messages/${uploads}.jpg`,
          width: 800,
          height: 600,
        };
      },
    });

    await fireEvent.press(await screen.findByTestId('add-photos'));
    expect(launch).toHaveBeenCalledWith(expect.objectContaining({ allowsMultipleSelection: true, selectionLimit: 4 }));
    await waitFor(() => expect(screen.getByTestId('photo-1')).toBeOnTheScreen());
    await waitFor(() => expect(screen.queryByTestId('photo-uploading-0')).toBeNull());

    await fireEvent.changeText(screen.getByTestId('message-input'), 'Here are the receipts');
    await fireEvent.press(screen.getByTestId('send'));

    const post = calls(request, '/me/conversations/c1/messages').find((c) => c.method === 'POST')!;
    expect(post.body).toMatchObject({
      body: 'Here are the receipts',
      images: [
        { url: 'https://res.cloudinary.com/demo/image/upload/shoppa/messages/1.jpg', width: 800, height: 600 },
        { url: 'https://res.cloudinary.com/demo/image/upload/shoppa/messages/2.jpg', width: 800, height: 600 },
      ],
    });
    expect(screen.queryByTestId('photo-0')).toBeNull();
    expect(await screen.findAllByTestId('message-photo-m12')).toHaveLength(2);
  });

  it('keeps Send off while a photo failed, until it is retried or removed', async () => {
    launch.mockResolvedValue({ canceled: false, assets: [asset(1)] });
    let uploads = 0;
    await openChat({
      '/uploads/message-image': () => {
        uploads += 1;
        if (uploads === 1) throw apiError(400, 'Choose a PNG or JPEG image.');
        return { url: 'https://res.cloudinary.com/demo/image/upload/shoppa/messages/1.jpg', width: 10, height: 10 };
      },
    });
    await fireEvent.press(await screen.findByTestId('add-photos'));
    expect(await screen.findByTestId('photo-retry-0')).toBeOnTheScreen();
    expect(screen.getByTestId('send')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('photo-retry-0'));
    await waitFor(() => expect(screen.getByTestId('send')).toBeEnabled());

    await fireEvent.press(screen.getByTestId('photo-remove-0'));
    expect(screen.queryByTestId('photo-0')).toBeNull();
    expect(screen.getByTestId('send')).toBeDisabled();
  });

  it('refuses a photo that is not PNG or JPEG', async () => {
    launch.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///a.gif', mimeType: 'image/gif', fileName: 'a.gif' }],
    });
    await openChat();
    await fireEvent.press(await screen.findByTestId('add-photos'));
    expect(await screen.findByText('Choose a PNG or JPEG image.')).toBeOnTheScreen();
    expect(screen.queryByTestId('photo-0')).toBeNull();
  });
});
