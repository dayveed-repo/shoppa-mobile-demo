// Reanimated 4 needs a native runtime; tests use a small mock instead
// (test/reanimated-mock.js).
jest.mock('react-native-reanimated', () => require('./test/reanimated-mock'));

// Secure storage is native; tests use an in-memory stand-in
// (test/secure-store-mock.js). Reset it with `__reset()` between tests.
jest.mock('expo-secure-store', () => require('./test/secure-store-mock'));

// Safe-area insets come from the native side; the library ships a Jest mock.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Keyboard handling is native; the library ships a Jest mock.
jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'));

// File access is native; tests use a File that keeps only its URI (test/file-system-mock.js).
jest.mock('expo-file-system', () => require('./test/file-system-mock'));

// Location is native; tests use jest.fn()s that start with location off (test/location-mock.js).
jest.mock('expo-location', () => require('./test/location-mock'));

// Sockets are network; tests use a fake that a test can drive as the server
// (test/socket-mock.js).
jest.mock('socket.io-client', () => require('./test/socket-mock'));

// The API address (src/lib/config.ts); the chat socket reads it on mount.
process.env.EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://api.test';
