import * as SecureStore from 'expo-secure-store';
import { fireEvent, screen } from 'expo-router/testing-library';

import { renderAuthApp, stubApi, user } from '../../../test/auth-app';

const store = SecureStore as unknown as { __store: Map<string, string> };

afterEach(() => jest.restoreAllMocks());

it('sends a signed-out user to sign-up step 1, with no back button', async () => {
  await renderAuthApp();
  expect(await screen.findByText('Sign up to Shoppa')).toBeOnTheScreen();
  expect(screen).toHavePathname('/signup/phone');
  expect(screen.queryByLabelText('Go back')).toBeNull();
});

it('sends a signed-in user home', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await renderAuthApp({ signedIn: true });
  expect(await screen.findByText('Hi, Ada')).toBeOnTheScreen();
});

it('keeps a signed-in user out of sign-up, even by link', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await renderAuthApp({ signedIn: true, initialUrl: '/signup/phone' });
  expect(await screen.findByText('Hi, Ada')).toBeOnTheScreen();
  expect(screen.queryByText('Sign up to Shoppa')).toBeNull();
});

it('log out revokes the session, clears it and returns to sign-up', async () => {
  const api = stubApi({ '/users/me': () => ({ user }), '/auth/logout': () => undefined });
  await renderAuthApp({ signedIn: true });
  await screen.findByText('Hi, Ada');

  await fireEvent.press(screen.getByText('Log out'));

  expect(await screen.findByText('Sign up to Shoppa')).toBeOnTheScreen();
  expect(api).toHaveBeenCalledWith(expect.objectContaining({ path: '/auth/logout', body: { refreshToken: 'r1' } }));
  expect(store.__store.has('shoppa.session')).toBe(false);
});
