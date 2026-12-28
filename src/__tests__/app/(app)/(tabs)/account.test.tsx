import { fireEvent, screen } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';

afterEach(() => jest.restoreAllMocks());

async function openAccount() {
  await renderAuthApp({ signedIn: true });
  await fireEvent.press(await screen.findByTestId('tab-account'));
}

it('shows the full name, the phone spaced out and the placeholder photo', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await openAccount();
  expect(await screen.findByText('Ada Obi')).toBeOnTheScreen();
  expect(screen.getByText('+234 803 123 4567')).toBeOnTheScreen();
  expect(screen.queryByTestId('account-avatar')).toBeNull();
  expect(screen.getByText('Log out')).toBeOnTheScreen();
  expect(screen.getByText('Open design system preview')).toBeOnTheScreen();
});

it('shows their photo when they have one', async () => {
  stubApi({
    '/users/me': () => ({
      user: { ...user, avatarUrl: 'https://res.cloudinary.com/x/a.png' },
    }),
  });
  await openAccount();
  expect(await screen.findByTestId('account-avatar')).toBeOnTheScreen();
});

it('offers a retry when the account fails to load', async () => {
  stubApi({
    '/users/me': () => {
      throw apiError(500, 'Internal server error');
    },
  });
  await openAccount();
  expect(await screen.findByText('Something went wrong on our side. Please try again.')).toBeOnTheScreen();
  expect(screen.getByText('Try again')).toBeOnTheScreen();
});
