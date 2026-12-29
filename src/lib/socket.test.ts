import * as socketIo from 'socket.io-client';

import { createChatConnection, UNAUTHORIZED } from './socket';

type FakeSocket = {
  url: string;
  options: { path: string; transports: string[]; autoConnect: boolean };
  connected: boolean;
  connect: jest.Mock;
  disconnect: jest.Mock;
  __emit: (event: string, ...args: unknown[]) => void;
  __auth: () => Promise<{ token: string }>;
};

const mock = socketIo as unknown as { __sockets: FakeSocket[]; __reset: () => void };
const flush = () => new Promise<void>((resolve) => setImmediate(() => resolve()));

function setup({ renewed = true, token = 'a1' }: { renewed?: boolean; token?: string | null } = {}) {
  mock.__reset();
  let current = token;
  const renewSession = jest.fn(async () => {
    if (renewed) current = 'a2';
    return renewed;
  });
  const onMessage = jest.fn();
  const onReconnect = jest.fn();
  const connection = createChatConnection({
    url: 'http://api.test',
    getToken: async () => current,
    renewSession,
    handlers: { 'message:new': onMessage },
    onReconnect,
  });
  const socket = mock.__sockets[0];
  return { connection, socket, renewSession, onMessage, onReconnect };
}

it('connects to /socket.io over websocket only when started, with the current token', async () => {
  const { connection, socket } = setup();
  expect(socket.url).toBe('http://api.test');
  expect(socket.options).toMatchObject({ path: '/socket.io', transports: ['websocket'], autoConnect: false });
  expect(socket.connect).not.toHaveBeenCalled();

  connection.start();
  expect(socket.connect).toHaveBeenCalledTimes(1);
  await expect(socket.__auth()).resolves.toEqual({ token: 'a1' });
});

it('passes server events to their handlers', () => {
  const { connection, socket, onMessage } = setup();
  connection.start();
  socket.__emit('connect');
  socket.__emit('message:new', { conversationId: 'c1' });
  expect(onMessage).toHaveBeenCalledWith({ conversationId: 'c1' });
});

it('asks for a reload after every connect but the first', () => {
  const { connection, socket, onReconnect } = setup();
  connection.start();
  socket.__emit('connect');
  expect(onReconnect).not.toHaveBeenCalled();
  socket.__emit('disconnect', 'transport close');
  socket.__emit('connect');
  expect(onReconnect).toHaveBeenCalledTimes(1);
});

it('renews the session and reconnects when the token is refused', async () => {
  const { connection, socket, renewSession } = setup();
  connection.start();
  socket.__emit('connect_error', new Error(UNAUTHORIZED));
  await flush();

  expect(renewSession).toHaveBeenCalledTimes(1);
  expect(socket.connect).toHaveBeenCalledTimes(2);
  await expect(socket.__auth()).resolves.toEqual({ token: 'a2' });
});

it('renews and reconnects when the server drops the socket at token expiry', async () => {
  const { connection, socket, renewSession } = setup();
  connection.start();
  socket.__emit('connect');
  socket.__emit('session:expired');
  socket.__emit('disconnect', 'io server disconnect');
  await flush();

  expect(renewSession).toHaveBeenCalledTimes(1);
  expect(socket.connect).toHaveBeenCalledTimes(2);
});

it('stops after one try when the renewed token is refused too', async () => {
  const { connection, socket, renewSession } = setup();
  connection.start();
  socket.__emit('connect_error', new Error(UNAUTHORIZED));
  await flush();
  socket.__emit('connect_error', new Error(UNAUTHORIZED));
  await flush();

  expect(renewSession).toHaveBeenCalledTimes(1);
  expect(socket.connect).toHaveBeenCalledTimes(2);
});

it('does not reconnect when the session could not be renewed', async () => {
  const { connection, socket } = setup({ renewed: false });
  connection.start();
  socket.__emit('connect_error', new Error(UNAUTHORIZED));
  await flush();
  expect(socket.connect).toHaveBeenCalledTimes(1);
});

it('leaves network errors to the socket.io retries', async () => {
  const { connection, socket, renewSession } = setup();
  connection.start();
  socket.__emit('connect_error', new Error('websocket error'));
  await flush();
  expect(renewSession).not.toHaveBeenCalled();
});

it('disconnects when stopped and does not renew after that', async () => {
  const { connection, socket, renewSession } = setup();
  connection.start();
  socket.__emit('connect');
  connection.stop();
  expect(socket.disconnect).toHaveBeenCalledTimes(1);
  socket.__emit('disconnect', 'io server disconnect');
  await flush();
  expect(renewSession).not.toHaveBeenCalled();
});
