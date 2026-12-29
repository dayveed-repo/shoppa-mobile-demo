import * as SecureStore from 'expo-secure-store';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import { LOGIN_FAILED } from '@/app/(auth)/login';

import { apiError, POST_TAB_GREETING, renderAuthApp, stubApi, user } from '../../../../test/auth-app';

const store = SecureStore as unknown as { __store: Map<string, string> };
const auth = { accessToken: 'a2', refreshToken: 'r2', user };

const API_URL = process.env.EXPO_PUBLIC_API_URL;
afterEach(() => {
  jest.restoreAllMocks();
  // Back to the address jest.setup.js gives every test (the chat socket reads it).
  process.env.EXPO_PUBLIC_API_URL = API_URL;
});

async function openLogin() {
  await renderAuthApp({ initialUrl: '/login' });
  await screen.findByText('Log in to Shoppa');
}

async function fill(phone = '0803 123 4567', password = ' Password1 ') {
  await fireEvent.changeText(screen.getByTestId('login-phone'), phone);
  await fireEvent.changeText(screen.getByTestId('login-password'), password);
}

it('keeps Log in disabled until the number is valid and a password is in', async () => {
  await openLogin();
  expect(screen.getByTestId('login-submit')).toBeDisabled();
  await fill('0803', 'Password1');
  expect(screen.getByTestId('login-submit')).toBeDisabled();
  await fill('08031234567', '');
  expect(screen.getByTestId('login-submit')).toBeDisabled();
  await fill();
  expect(screen.getByTestId('login-submit')).toBeEnabled();
});

it('logs in with the number in E.164 and the trimmed password, then goes Home', async () => {
  const api = stubApi({ '/auth/login': () => auth, '/users/me': () => ({ user }) });
  await openLogin();
  await fill();
  await fireEvent.press(screen.getByTestId('login-submit'));

  expect(await screen.findByText(POST_TAB_GREETING)).toBeOnTheScreen();
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({ path: '/auth/login', body: { phone: '+2348031234567', password: 'Password1' }, auth: false }),
  );
  expect(JSON.parse(store.__store.get('shoppa.session') ?? '{}')).toEqual({ accessToken: 'a2', refreshToken: 'r2' });
  // A returning user goes straight Home, never Welcome.
  expect(screen.queryByText('Welcome to Shoppa')).toBeNull();
});

it('shows the mockup message above the button for wrong details, and clears it on edit', async () => {
  stubApi({
    '/auth/login': () => {
      throw apiError(401, 'Phone number or password is incorrect.');
    },
  });
  await openLogin();
  await fill();
  await fireEvent.press(screen.getByTestId('login-submit'));
  expect(await screen.findByText(LOGIN_FAILED)).toBeOnTheScreen();
  expect(store.__store.has('shoppa.session')).toBe(false);

  await fireEvent.changeText(screen.getByTestId('login-password'), 'Password2');
  expect(screen.queryByText(LOGIN_FAILED)).toBeNull();
});

it('explains too many attempts', async () => {
  stubApi({
    '/auth/login': () => {
      throw apiError(429, 'ThrottlerException: Too Many Requests');
    },
  });
  await openLogin();
  await fill();
  await fireEvent.press(screen.getByTestId('login-submit'));
  expect(await screen.findByText('Too many attempts. Wait a moment and try again.')).toBeOnTheScreen();
});

it('explains being offline, and Log in retries', async () => {
  let calls = 0;
  stubApi({
    '/auth/login': () => {
      calls += 1;
      if (calls === 1) throw new TypeError('Network request failed');
      return auth;
    },
    '/users/me': () => ({ user }),
  });
  await openLogin();
  await fill();
  await fireEvent.press(screen.getByTestId('login-submit'));
  expect(await screen.findByText(/You're offline/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('login-submit'));
  expect(await screen.findByText(POST_TAB_GREETING)).toBeOnTheScreen();
});

it('sends only one request when Log in is tapped twice', async () => {
  let release: () => void = () => {};
  const api = stubApi({
    '/auth/login': () => new Promise((resolve) => (release = () => resolve(auth))),
    '/users/me': () => ({ user }),
  });
  await openLogin();
  await fill();
  await fireEvent.press(screen.getByTestId('login-submit'));
  await fireEvent.press(screen.getByTestId('login-submit'));
  await act(async () => release());
  await screen.findByText(POST_TAB_GREETING);
  expect(api.mock.calls.filter(([r]) => r.path === '/auth/login')).toHaveLength(1);
});

it('links to Sign up', async () => {
  await openLogin();
  await fireEvent.press(screen.getByText('Sign up'));
  expect(await screen.findByText('Sign up to Shoppa')).toBeOnTheScreen();
  expect(screen).toHavePathname('/signup/phone');
});

it('when the session ends, lands on Log in with the message, then Sign up still works', async () => {
  // Real API client: /users/me is refused and so is the refresh.
  process.env.EXPO_PUBLIC_API_URL = 'http://api.test';
  const json = (status: number, body: unknown) =>
    Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(JSON.stringify(body)) } as Response);
  jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = String(input);
    if (url.endsWith('/users/me')) return json(401, { statusCode: 401, message: 'Unauthorized' });
    if (url.endsWith('/auth/refresh')) return json(401, { statusCode: 401, message: 'Unauthorized' });
    return json(404, {});
  });
  await renderAuthApp({ signedIn: true });

  expect(await screen.findByText('Your session has ended. Please log in again.')).toBeOnTheScreen();
  // (The test router's pathname lags behind guard redirects, so check the screen.)
  expect(screen.getByText('Log in to Shoppa')).toBeOnTheScreen();
  expect(screen.queryByText('Sign up to Shoppa')).toBeNull();
  expect(store.__store.has('shoppa.session')).toBe(false);

  // The note is for this visit only: Sign up is reachable, not bounced back.
  await fireEvent.press(screen.getByText('Sign up'));
  expect(await screen.findByText('Sign up to Shoppa')).toBeOnTheScreen();
  expect(screen.queryByText('Your session has ended. Please log in again.')).toBeNull();
});

it('the session-ended message goes once the user starts typing', async () => {
  process.env.EXPO_PUBLIC_API_URL = 'http://api.test';
  jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
    Promise.resolve({ ok: false, status: 401, text: () => Promise.resolve('{"statusCode":401}') } as Response),
  );
  await renderAuthApp({ signedIn: true });
  await screen.findByText('Your session has ended. Please log in again.');
  await fireEvent.changeText(screen.getByTestId('login-phone'), '0803');
  expect(screen.queryByText('Your session has ended. Please log in again.')).toBeNull();
  expect(screen.getByText('Log in to Shoppa')).toBeOnTheScreen();
});
