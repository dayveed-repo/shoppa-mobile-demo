import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';

const store = SecureStore as unknown as { __store: Map<string, string> };

const auth = { accessToken: 'a-new', refreshToken: 'r-new', user };
const filled = {
  phone: '+2348031234567',
  signupToken: 'pass-1',
  firstName: 'Ada',
  lastName: 'Obi',
  email: 'ada@mail.com',
  password: 'Password1',
};

let appended: [string, unknown][] = [];
beforeEach(() => {
  appended = [];
  // Record what register appends; Node's FormData can't hold React Native's
  // { uri, name, type } file objects, so nothing is passed on.
  jest.spyOn(FormData.prototype, 'append').mockImplementation((name: string, value: unknown) => {
    appended.push([name, value]);
  });
});
afterEach(() => jest.restoreAllMocks());

async function openGoal(draft = {}) {
  await renderAuthApp({ initialUrl: '/signup/goal', draft: { ...filled, ...draft } });
  await screen.findByText('What is your main goal on Shoppa?');
}

it('shows "Buy stuff" chosen and locked, and "Earn Money" coming soon', async () => {
  await openGoal();
  expect(screen.getByLabelText('Step 3 of 3')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Buy stuff', checked: true })).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Earn Money, coming soon' })).toBeDisabled();
  expect(screen.getByRole('radio', { name: 'Earn Money, coming soon' })).not.toBeChecked();
  expect(screen.getByText('Coming soon')).toBeOnTheScreen();
});

it('creates the account with every detail and the BUY goal, then shows Welcome', async () => {
  const api = stubApi({ '/auth/register': () => auth });
  await openGoal();

  await fireEvent.press(screen.getByTestId('goal-continue'));

  expect(await screen.findByText('Welcome to Shoppa')).toBeOnTheScreen();
  expect(api).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', path: '/auth/register', auth: false }));
  expect(Object.fromEntries(appended)).toEqual({
    signupToken: 'pass-1',
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada@mail.com',
    password: 'Password1',
    goal: 'BUY',
  });
  expect(JSON.parse(store.__store.get('shoppa.session') ?? '{}')).toEqual({ accessToken: 'a-new', refreshToken: 'r-new' });
});

it('sends the chosen photo with the account', async () => {
  stubApi({ '/auth/register': () => auth });
  await openGoal({ avatar: { uri: 'file:///me.png', mimeType: 'image/png', fileName: 'me.png' } });
  await fireEvent.press(screen.getByTestId('goal-continue'));
  await screen.findByText('Welcome to Shoppa');
  const avatar = appended.find(([name]) => name === 'avatar')?.[1];
  expect(avatar).toMatchObject({ uri: 'file:///me.png', name: 'me.png' });
});

it('a taken email goes back to Create a Profile with the message under Email', async () => {
  stubApi({
    '/auth/register': () => {
      throw apiError(409, 'This email address already has an account.', {
        email: 'This email address already has an account.',
      });
    },
  });
  // Start on the profile step so going back lands there, as in the real flow.
  await renderAuthApp({ initialUrl: '/signup/profile', draft: filled });
  await screen.findByText('Create a Profile');
  await fireEvent.press(screen.getByTestId('profile-continue'));
  await screen.findByText('What is your main goal on Shoppa?');

  await fireEvent.press(screen.getByTestId('goal-continue'));

  expect(await screen.findByText('This email address already has an account.')).toBeOnTheScreen();
  expect(screen.getByText('Create a Profile')).toBeOnTheScreen();
  expect(screen.getByTestId('profile-continue')).toBeDisabled();
  expect(store.__store.has('shoppa.session')).toBe(false);
});

it('an expired sign-up pass goes back to the phone step with a note', async () => {
  stubApi({
    '/auth/register': () => {
      throw apiError(401, 'Your sign-up session has expired. Verify your phone number again.');
    },
  });
  await renderAuthApp({ initialUrl: '/signup/phone', draft: filled });
  await screen.findByText('Sign up to Shoppa');
  await act(async () => router.push('/signup/goal'));
  await screen.findByText('What is your main goal on Shoppa?');

  await fireEvent.press(screen.getByTestId('goal-continue'));

  expect(await screen.findByText('Your sign-up session has expired. Verify your phone number again.')).toBeOnTheScreen();
  expect(screen.getByText('Sign up to Shoppa')).toBeOnTheScreen();
});

it('shows other failures under the button, and Continue retries', async () => {
  let calls = 0;
  stubApi({
    '/auth/register': () => {
      calls += 1;
      if (calls === 1) throw apiError(500, 'Internal server error');
      return auth;
    },
  });
  await openGoal();
  await fireEvent.press(screen.getByTestId('goal-continue'));
  expect(await screen.findByText('Something went wrong on our side. Please try again.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('goal-continue'));
  expect(await screen.findByText('Welcome to Shoppa')).toBeOnTheScreen();
});

it('creates only one account when Continue is tapped twice', async () => {
  let release: () => void = () => {};
  const api = stubApi({ '/auth/register': () => new Promise((resolve) => (release = () => resolve(auth))) });
  await openGoal();
  await fireEvent.press(screen.getByTestId('goal-continue'));
  await fireEvent.press(screen.getByTestId('goal-continue'));
  await act(async () => release());
  await screen.findByText('Welcome to Shoppa');
  await waitFor(() => expect(api.mock.calls.filter(([r]) => r.path === '/auth/register')).toHaveLength(1));
});
