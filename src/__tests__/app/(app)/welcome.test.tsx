import { fireEvent, screen } from 'expo-router/testing-library';

import { POST_TAB_GREETING, renderAuthApp, stubApi, user } from '../../../../test/auth-app';

afterEach(() => jest.restoreAllMocks());

const auth = { accessToken: 'a-new', refreshToken: 'r-new', user };
const filled = {
  phone: '+2348031234567',
  signupToken: 'pass-1',
  firstName: 'Ada',
  lastName: 'Obi',
  email: 'ada@mail.com',
  password: 'Password1',
};

it('after sign-up, Welcome leads to Home and does not come back', async () => {
  stubApi({ '/auth/register': () => auth, '/users/me': () => ({ user }) });
  await renderAuthApp({ initialUrl: '/signup/goal', draft: filled });
  await screen.findByText('What is your main goal on Shoppa?');
  await fireEvent.press(screen.getByTestId('goal-continue'));

  expect(await screen.findByText('Clear your shopping list quick and easy.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Continue to Home'));

  expect(await screen.findByText(POST_TAB_GREETING)).toBeOnTheScreen();
  expect(screen.queryByText('Welcome to Shoppa')).toBeNull();
});

it('a returning user never sees Welcome, even by link', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await renderAuthApp({ signedIn: true, initialUrl: '/welcome' });
  expect(await screen.findByText(POST_TAB_GREETING)).toBeOnTheScreen();
  expect(screen.queryByText('Welcome to Shoppa')).toBeNull();
});
