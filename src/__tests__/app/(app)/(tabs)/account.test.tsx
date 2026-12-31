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

it('shows the name, email, placeholder photo, wallet card and Logout', async () => {
  stubApi(ok);
  await openAccount();
  expect(await screen.findByText('Ada Obi')).toBeOnTheScreen();
  expect(screen.getByTestId('account-email')).toHaveTextContent('ada@mail.com');
  expect(screen.queryByTestId('account-avatar')).toBeNull();
  expect(await screen.findByTestId('wallet-balance')).toHaveTextContent('₦60,460');
  expect(screen.getByText('Logout')).toBeOnTheScreen();
});

it('lists the Figma rows under their sections, without Change Password', async () => {
  stubApi(ok);
  await openAccount();
  await screen.findByText('Ada Obi');
  for (const label of ['Account', 'Security', 'Help & Feedback']) {
    expect(screen.getByRole('header', { name: label })).toBeOnTheScreen();
  }
  for (const label of ['Profile', 'My Addresses', 'Notifications', 'Forgot Password']) {
    expect(screen.getByRole(label === 'Notifications' ? 'switch' : 'button', { name: label })).toBeOnTheScreen();
  }
  for (const label of ['Report a Problem', 'Feedback']) {
    expect(screen.getByRole('button', { name: `${label}, coming soon` })).toBeOnTheScreen();
  }
  expect(screen.getAllByText('Soon')).toHaveLength(2);
  expect(screen.queryByText('Change Password')).toBeNull();
});

it.each([
  ['row-report', 'Report a Problem is coming soon'],
  ['row-feedback', 'Feedback is coming soon'],
])('says %s is coming soon', async (row, message) => {
  stubApi(ok);
  await openAccount();
  await fireEvent.press(await screen.findByTestId(row));
  expect(await screen.findByText(message)).toBeOnTheScreen();
});

it('keeps the Notifications switch off and says it is coming soon', async () => {
  stubApi(ok);
  await openAccount();
  const toggle = await screen.findByTestId('row-notifications-switch');
  expect(toggle).toHaveProp('value', false);
  await fireEvent(toggle, 'valueChange', true);
  expect(await screen.findByText('Notifications are coming soon')).toBeOnTheScreen();
  expect(screen.getByTestId('row-notifications-switch')).toHaveProp('value', false);
  await fireEvent.press(screen.getByTestId('row-notifications'));
  expect(screen.getByTestId('row-notifications-switch')).toHaveProp('value', false);
});

it('opens My Addresses from its row', async () => {
  stubApi({ ...ok, '/me/addresses': () => ({ addresses: [], page: 1, limit: 20, total: 0, totalPages: 0 }) });
  await openAccount();
  await fireEvent.press(await screen.findByTestId('row-addresses'));
  expect(await screen.findByText('Save places you get deliveries to. They show up when you post.')).toBeOnTheScreen();
});

it('opens Profile from its row', async () => {
  stubApi(ok);
  await openAccount();
  await fireEvent.press(await screen.findByTestId('row-profile'));
  expect(await screen.findByText('Update your details. Your phone number stays the same.')).toBeOnTheScreen();
  expect(screen).toHavePathname('/settings/profile');
});

it('logs out from the Logout button', async () => {
  stubApi({ ...ok, '/auth/logout': () => undefined });
  await openAccount();
  await fireEvent.press(await screen.findByText('Logout'));
  expect(await screen.findByText('Welcome to Shoppa')).toBeOnTheScreen();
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
