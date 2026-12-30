import { fireEvent, screen } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { transactionsPage, wallet } from '../../../../../test/order-fixtures';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

afterEach(() => jest.restoreAllMocks());

const ok = {
  '/users/me': () => ({ user }),
  '/me/wallet': () => ({ wallet: wallet() }),
  '/me/wallet/transactions': () => transactionsPage([]),
};

async function openAccount() {
  await renderAuthApp({ signedIn: true });
  await fireEvent.press(await screen.findByTestId('tab-account'));
}

it('shows the name, email, placeholder photo, wallet card and Log out', async () => {
  stubApi(ok);
  await openAccount();
  expect(await screen.findByText('Ada Obi')).toBeOnTheScreen();
  expect(screen.getByTestId('account-email')).toHaveTextContent('ada@mail.com');
  expect(screen.queryByTestId('account-avatar')).toBeNull();
  expect(await screen.findByTestId('wallet-balance')).toHaveTextContent('₦60,460');
  expect(screen.getByText('Log out')).toBeOnTheScreen();
  expect(screen.getByText('Open design system preview')).toBeOnTheScreen();
});

it('shows their photo when they have one', async () => {
  stubApi({ ...ok, '/users/me': () => ({ user: { ...user, avatarUrl: 'https://res.cloudinary.com/x/a.png' } }) });
  await openAccount();
  expect(await screen.findByTestId('account-avatar')).toBeOnTheScreen();
});

it('opens the wallet from the card', async () => {
  stubApi(ok);
  await openAccount();
  await fireEvent.press(await screen.findByTestId('wallet-card'));
  expect(await screen.findByTestId('wallet-screen')).toBeOnTheScreen();
});

it('says the account number was copied', async () => {
  stubApi(ok);
  await openAccount();
  await fireEvent.press(await screen.findByTestId('wallet-copy'));
  expect(await screen.findByText('Account number copied')).toBeOnTheScreen();
});

it('offers a retry when the wallet fails to load, and keeps the rest', async () => {
  stubApi({
    ...ok,
    '/me/wallet': () => {
      throw apiError(500, 'Internal server error');
    },
  });
  await openAccount();
  expect(await screen.findByText('We couldn’t load your wallet')).toBeOnTheScreen();
  expect(screen.getByText('Ada Obi')).toBeOnTheScreen();
});

it('offers a retry when the account fails to load', async () => {
  stubApi({
    ...ok,
    '/users/me': () => {
      throw apiError(500, 'Internal server error');
    },
  });
  await openAccount();
  expect(await screen.findByText('Something went wrong on our side. Please try again.')).toBeOnTheScreen();
  expect(screen.getByText('Try again')).toBeOnTheScreen();
});
