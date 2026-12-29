import { api } from '@/lib/api';

import {
  chatKeys,
  fetchConversation,
  fetchConversations,
  fetchMessages,
  fetchUnreadChats,
  markChatRead,
  sendMessage,
  uploadMessageImage,
} from './chat-api';

afterEach(() => jest.restoreAllMocks());

const stub = (answer: unknown) => jest.spyOn(api, 'request').mockResolvedValue(answer);

it('keeps every chat query under one key', () => {
  for (const key of [chatKeys.list, chatKeys.unread, chatKeys.detail('c1'), chatKeys.messages('c1')]) {
    expect(key[0]).toBe(chatKeys.all[0]);
  }
});

it('asks for chats and messages page by page', async () => {
  const request = stub({});
  await fetchConversations({ page: 2 });
  await fetchMessages({ id: 'c 1', page: 1 });
  await fetchUnreadChats();
  expect(request.mock.calls.map(([call]) => call.path)).toEqual([
    '/me/conversations?page=2&limit=20',
    '/me/conversations/c%201/messages?page=1&limit=30',
    '/me/conversations/unread',
  ]);
});

it('unwraps one chat and a sent message', async () => {
  stub({ conversation: { id: 'c1' } });
  await expect(fetchConversation('c1')).resolves.toEqual({ id: 'c1' });
  const request = stub({ message: { id: 'm1' } });
  await expect(sendMessage('c1', { clientId: 'k1', body: 'Hi' })).resolves.toEqual({ id: 'm1' });
  expect(request).toHaveBeenCalledWith({
    method: 'POST',
    path: '/me/conversations/c1/messages',
    body: { clientId: 'k1', body: 'Hi' },
  });
});

it('marks a chat read', async () => {
  const request = stub({ read: 2, readAt: '2026-12-29T12:00:00.000Z' });
  await markChatRead('c1');
  expect(request).toHaveBeenCalledWith({ method: 'POST', path: '/me/conversations/c1/read' });
});

it('uploads a chat photo as multipart with a longer timeout', async () => {
  const request = stub({ url: 'u', width: 1, height: 1 });
  await uploadMessageImage({ uri: 'file:///photo.jpg', mimeType: 'image/jpeg', fileSize: 1000 } as never);
  const [call] = request.mock.calls[0];
  expect(call).toMatchObject({ method: 'POST', path: '/uploads/message-image', timeoutMs: 60_000 });
  expect(call.body).toBeInstanceOf(FormData);
});
