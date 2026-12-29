import { io } from 'socket.io-client';

/** The connect error the server gives a missing, bad or expired token. */
export const UNAUTHORIZED = 'unauthorized';

type ChatConnectionOptions = {
  url: string;
  /** The current access token, read on every connect so a renewed one is used. */
  getToken: () => Promise<string | null>;
  /** Renews the token pair; true when there's a fresh one to connect with. */
  renewSession: () => Promise<boolean>;
  /** What to do with each server event, by name. */
  handlers: Record<string, (payload: never) => void>;
  /** After every connect but the first: reload what may have been missed meanwhile. */
  onReconnect: () => void;
};

/**
 * The chat socket (prompts/06-messaging.md). It only listens: messages go out
 * through the REST API. socket.io reconnects by itself after network drops;
 * this adds the two cases it leaves to the app: the server refusing the token
 * (`connect_error` "unauthorized") and dropping the socket when the token runs
 * out (`session:expired`, then disconnect "io server disconnect"). Both renew
 * the session once and reconnect; a second refusal in a row stops there.
 */
export function createChatConnection(options: ChatConnectionOptions) {
  const socket = io(options.url, {
    path: '/socket.io',
    transports: ['websocket'],
    autoConnect: false,
    auth: (send) => {
      void options.getToken().then((token) => send({ token: token ?? '' }));
    },
  });

  let running = false;
  let connectedBefore = false;
  let renewTried = false;

  async function renewAndReconnect() {
    if (!running || renewTried) return;
    renewTried = true;
    const renewed = await options.renewSession();
    if (renewed && running) socket.connect();
  }

  socket.on('connect', () => {
    renewTried = false;
    if (connectedBefore) options.onReconnect();
    connectedBefore = true;
  });
  socket.on('connect_error', (error: Error) => {
    if (error.message === UNAUTHORIZED) void renewAndReconnect();
  });
  socket.on('disconnect', (reason: string) => {
    if (reason === 'io server disconnect') void renewAndReconnect();
  });
  for (const [event, handler] of Object.entries(options.handlers)) {
    socket.on(event, handler as (payload: unknown) => void);
  }

  return {
    /** Connects (the app is in front and signed in). */
    start() {
      running = true;
      renewTried = false;
      if (!socket.connected) socket.connect();
    },
    /** Disconnects (the app went to the background, or signed out). */
    stop() {
      running = false;
      socket.disconnect();
    },
    /** Disconnects for good and drops every listener. */
    close() {
      running = false;
      socket.removeAllListeners();
      socket.disconnect();
    },
  };
}
