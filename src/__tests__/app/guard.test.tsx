import * as SecureStore from 'expo-secure-store';
import { fireEvent, screen } from 'expo-router/testing-library';

import { POST_TAB_GREETING, renderAuthApp, stubApi, user } from '../../../test/auth-app';

const store = SecureStore as unknown as { __store: Map<string, string> };

afterEach(() => jest.restoreAllMocks());

it('sends a signed-out user to onboarding', async () => {
  await renderAuthApp();
  expect(await screen.findByText('Welcome to Shoppa')).toBeOnTheScreen();
  expect(screen).toHavePathname('/onboarding');
});

it('sends a signed-in user to the Post tab', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await renderAuthApp({ signedIn: true });
  expect(await screen.findByText(POST_TAB_GREETING)).toBeOnTheScreen();
});

it('keeps a signed-in user out of sign-up, even by link', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await renderAuthApp({ signedIn: true, initialUrl: '/signup/phone' });
  expect(await screen.findByText(POST_TAB_GREETING)).toBeOnTheScreen();
  expect(screen.queryByText('Sign up to Shoppa')).toBeNull();
});

it('log out revokes the session, clears it and returns to onboarding', async () => {
  const api = stubApi({ '/users/me': () => ({ user }), '/auth/logout': () => undefined });
  await renderAuthApp({ signedIn: true });
  await screen.findByText(POST_TAB_GREETING);

  await fireEvent.press(screen.getByTestId('tab-account'));
  await fireEvent.press(await screen.findByText('Log out'));

  expect(await screen.findByText('Welcome to Shoppa')).toBeOnTheScreen();
  expect(api).toHaveBeenCalledWith(expect.objectContaining({ path: '/auth/logout', body: { refreshToken: 'r1' } }));
  expect(store.__store.has('shoppa.session')).toBe(false);
});
