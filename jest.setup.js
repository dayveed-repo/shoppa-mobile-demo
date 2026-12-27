// Reanimated 4 needs a native runtime; tests use a small mock instead
// (test/reanimated-mock.js).
jest.mock('react-native-reanimated', () => require('./test/reanimated-mock'));
