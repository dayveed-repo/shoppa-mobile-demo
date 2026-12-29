// socket.io-client stand-in: `io()` returns a fake socket that records what
// the app does and lets a test play the server with `__emit(event, ...args)`.
// Every socket made is in `__sockets`, newest last; `__reset()` empties it.
const sockets = [];

function io(url, options) {
  const listeners = {};
  const socket = {
    url,
    options,
    connected: false,
    on(event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
      return socket;
    },
    removeAllListeners() {
      for (const key of Object.keys(listeners)) delete listeners[key];
      return socket;
    },
    connect: jest.fn(() => socket),
    disconnect: jest.fn(() => {
      socket.connected = false;
      return socket;
    }),
    /** Plays the server: `connect` and `disconnect` also set `connected`. */
    __emit(event, ...args) {
      if (event === 'connect') socket.connected = true;
      if (event === 'disconnect') socket.connected = false;
      for (const fn of (listeners[event] || []).slice()) fn(...args);
    },
    /** The `auth` payload the socket would send now. */
    __auth() {
      return new Promise((resolve) => options.auth(resolve));
    },
  };
  sockets.push(socket);
  return socket;
}

module.exports = {
  io,
  __sockets: sockets,
  __reset() {
    sockets.length = 0;
  },
};
