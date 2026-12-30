import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { transaction, transactionsPage, wallet } from '../../../../../test/order-fixtures';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

afterEach(() => jest.restoreAllMocks());

const local = (y: number, m: number, d: number) => new Date(y, m, d, 14, 24).toISOString();

const history = [
  transaction('t1', {
    kind: 'PAYMENT',
    title: 'Grocery (food stuffs) · 1st of 3',
    amount: -1_666_666,
    createdAt: local(2027, 0, 2),
  }),
  transaction('t2', { amount: 2_000_000, createdAt: local(2026, 11, 29) }),
];

async function openWallet(handlers: Record<string, () => unknown> = {}) {
  const request = stubApi({
    '/users/me': () => ({ user }),
    '/me/wallet': () => ({ wallet: wallet() }),
    '/me/wallet/transactions': () => transactionsPage(history),
    ...handlers,
  });
  await renderAuthApp({ signedIn: true, initialUrl: '/wallet' });
  await screen.findByTestId('wallet-screen');
  return request;
}

it('shows the card and the history by month, money in green and out dark', async () => {
  await openWallet();
  expect(await screen.findByText('Grocery (food stuffs) · 1st of 3')).toBeOnTheScreen();
  expect(screen.getAllByTestId('wallet-month').map((m) => m.props.children)).toEqual(['JANUARY 2027', 'DECEMBER 2026']);
  expect(screen.getByTestId('transaction-t1-amount')).toHaveTextContent('−₦16,666.66');
  expect(screen.getByTestId('transaction-t1-amount').props.className).toContain('text-ink-strong');
  expect(screen.getByTestId('transaction-t2-amount')).toHaveTextContent('+₦20,000');
  expect(screen.getByTestId('transaction-t2-amount').props.className).toContain('text-success');
});

it('loads the next page as the user scrolls', async () => {
  const request = await openWallet({
    '/me/wallet/transactions': () => transactionsPage(history, { total: 3, totalPages: 2 }),
  });
  await screen.findByTestId('transaction-t1');
  request.mockImplementation(async ({ path }) =>
    path.includes('page=2') ? transactionsPage([transaction('t3')], { page: 2, total: 3, totalPages: 2 }) : {},
  );
  await act(() => screen.getByTestId('wallet-list').props.onEndReached());
  expect(await screen.findByTestId('transaction-t3')).toBeOnTheScreen();
});

it('says when there are no transactions yet', async () => {
  await openWallet({ '/me/wallet/transactions': () => transactionsPage([]) });
  expect(await screen.findByText('No transactions yet')).toBeOnTheScreen();
});

it('offers a retry when the history fails, under a working card', async () => {
  await openWallet({
    '/me/wallet/transactions': () => {
      throw apiError(500, 'Internal server error');
    },
  });
  expect(await screen.findByText('We couldn’t load your transactions')).toBeOnTheScreen();
  expect(screen.getByTestId('wallet-balance')).toBeOnTheScreen();
});

it('offers a retry when the wallet fails', async () => {
  await openWallet({
    '/me/wallet': () => {
      throw apiError(500, 'Internal server error');
    },
  });
  expect(await screen.findByText('Try again')).toBeOnTheScreen();
});

describe('top up', () => {
  it('checks the amount like the API before sending', async () => {
    await openWallet();
    await fireEvent.press(await screen.findByTestId('wallet-top-up'));
    expect(screen.getByTestId('top-up-limits')).toHaveTextContent(
      '₦100 to ₦10,000,000 per top-up. Your wallet holds up to ₦10,000,000.',
    );
    expect(screen.getByTestId('top-up-submit')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('top-up-amount'), '50');
    expect(screen.getByText('Top up at least ₦100.')).toBeOnTheScreen();
    expect(screen.getByTestId('top-up-submit')).toBeDisabled();

    // ₦60,460 in the wallet: room for ₦9,939,540.
    await fireEvent.changeText(screen.getByTestId('top-up-amount'), '9,950,000');
    expect(screen.getByText('Your wallet can hold up to ₦10,000,000. You can add up to ₦9,939,540.')).toBeOnTheScreen();
  });

  it('tops up with a quick amount, shows the new balance and a toast', async () => {
    const request = await openWallet({
      '/me/wallet/top-ups': () => ({ transaction: transaction('t9'), wallet: wallet({ balanceAmount: 8_046_000 }) }),
    });
    await fireEvent.press(await screen.findByTestId('wallet-top-up'));
    await fireEvent.press(screen.getByTestId('top-up-quick-20000'));
    expect(screen.getByText('Top up ₦20,000')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('top-up-submit'));

    expect(await screen.findByText('Added ₦20,000 to your wallet')).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByTestId('wallet-balance')).toHaveTextContent('₦80,460'));
    expect(request).toHaveBeenCalledWith({
      method: 'POST',
      path: '/me/wallet/top-ups',
      body: { clientId: expect.any(String), amount: 20_000 },
    });
  });

  it('shows the API’s refusal under the button and sends the same top-up again on retry', async () => {
    let calls = 0;
    const request = await openWallet({
      '/me/wallet/top-ups': () => {
        calls += 1;
        if (calls === 1) throw apiError(409, 'Your wallet is full. It can hold up to ₦10,000,000.');
        return { transaction: transaction('t9'), wallet: wallet() };
      },
    });
    await fireEvent.press(await screen.findByTestId('wallet-top-up'));
    await fireEvent.press(screen.getByTestId('top-up-quick-5000'));
    await fireEvent.press(screen.getByTestId('top-up-submit'));
    expect(await screen.findByText('Your wallet is full. It can hold up to ₦10,000,000.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('top-up-submit'));
    expect(await screen.findByText('Added ₦5,000 to your wallet')).toBeOnTheScreen();
    const ids = request.mock.calls
      .filter(([call]) => call.path === '/me/wallet/top-ups')
      .map(([call]) => (call.body as { clientId: string }).clientId);
    expect(ids[1]).toBe(ids[0]);
  });
});
