import { screen } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi, user } from '../../../../test/auth-app';

afterEach(() => jest.restoreAllMocks());

it('greets the user by first name, with the placeholder photo', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await renderAuthApp({ signedIn: true });
  expect(await screen.findByText('Hi, Ada')).toBeOnTheScreen();
  expect(screen.queryByTestId('home-avatar')).toBeNull();
  expect(screen.getByText('Open design system preview')).toBeOnTheScreen();
});

it('shows their photo when they have one', async () => {
  stubApi({ '/users/me': () => ({ user: { ...user, avatarUrl: 'https://res.cloudinary.com/x/a.png' } }) });
  await renderAuthApp({ signedIn: true });
  expect(await screen.findByTestId('home-avatar')).toBeOnTheScreen();
});

it('offers a retry when the account fails to load', async () => {
  stubApi({
    '/users/me': () => {
      throw apiError(500, 'Internal server error');
    },
  });
  await renderAuthApp({ signedIn: true });
  expect(await screen.findByText('Something went wrong on our side. Please try again.')).toBeOnTheScreen();
  expect(screen.getByText('Try again')).toBeOnTheScreen();
});
