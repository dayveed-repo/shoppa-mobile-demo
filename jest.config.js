/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Packages that ship untranspiled code and must go through Babel in tests.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|react-native-svg|nativewind|react-native-css-interop|standard-navigation)',
  ],
  moduleNameMapper: {
    // expo-router/testing-library loads Reanimated's own mock, which needs a
    // native runtime; point it at ours (test/reanimated-mock.js).
    '^react-native-reanimated/mock$': '<rootDir>/test/reanimated-mock.js',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFiles: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/.maestro/'],
};
