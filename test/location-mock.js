// Location is native; tests get jest.fn()s. By default location is off and
// can be asked for; a test sets what each call answers.
module.exports = {
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true, status: 'undetermined' })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true, status: 'denied' })),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 6.43, longitude: 3.47 } })),
  reverseGeocodeAsync: jest.fn(async () => []),
};
