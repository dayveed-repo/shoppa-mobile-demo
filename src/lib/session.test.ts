import * as SecureStore from 'expo-secure-store';

import { clearTokens, loadTokens, resetTokenCacheForTests, saveTokens } from './session';

const store = SecureStore as unknown as { __reset: () => void; __store: Map<string, string> };
const tokens = { accessToken: 'access-1', refreshToken: 'refresh-1' };

beforeEach(() => {
  store.__reset();
  resetTokenCacheForTests();
  jest.clearAllMocks();
});

it('starts empty', async () => {
  expect(await loadTokens()).toBeNull();
});

it('saves to secure storage and reads back after a restart', async () => {
  await saveTokens(tokens);
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith('shoppa.session', JSON.stringify(tokens));

  resetTokenCacheForTests(); // as if the app restarted
  expect(await loadTokens()).toEqual(tokens);
});

it('reads secure storage once, then uses the copy in memory', async () => {
  await saveTokens(tokens);
  resetTokenCacheForTests();
  await loadTokens();
  await loadTokens();
  expect(SecureStore.getItemAsync).toHaveBeenCalledTimes(1);
});

it('clears both storage and memory', async () => {
  await saveTokens(tokens);
  await clearTokens();
  expect(await loadTokens()).toBeNull();
  resetTokenCacheForTests();
  expect(await loadTokens()).toBeNull();
});

it('treats an unreadable entry as signed out', async () => {
  store.__store.set('shoppa.session', '{not json');
  expect(await loadTokens()).toBeNull();
  store.__store.set('shoppa.session', JSON.stringify({ accessToken: 1 }));
  resetTokenCacheForTests();
  expect(await loadTokens()).toBeNull();
});
