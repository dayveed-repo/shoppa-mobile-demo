import { api } from '@/lib/api';

import {
  fetchTransactions,
  fetchWallet,
  formatAccountNumber,
  formatSignedMoney,
  TOP_UP_LIMITS_LINE,
  topUpError,
  topUpWallet,
  walletKeys,
} from './wallet-api';

afterEach(() => jest.restoreAllMocks());

it('keeps the wallet and its history under one key', () => {
  expect(walletKeys.transactions[0]).toBe(walletKeys.all[0]);
});

it('reads the wallet, pages its history and tops up', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue({ wallet: { balanceAmount: 1 } });
  await expect(fetchWallet()).resolves.toEqual({ balanceAmount: 1 });
  await fetchTransactions({ page: 2 });
  await topUpWallet({ clientId: 'k1', amount: 20_000 });
  expect(request.mock.calls.map(([call]) => call)).toEqual([
    { path: '/me/wallet' },
    { path: '/me/wallet/transactions?page=2&limit=20' },
    { method: 'POST', path: '/me/wallet/top-ups', body: { clientId: 'k1', amount: 20_000 } },
  ]);
});

describe('topUpError', () => {
  it('takes ₦100 to ₦10,000,000 in one top-up, in the API’s words', () => {
    expect(topUpError(null, 0)).toBeNull();
    expect(topUpError(100, 0)).toBeNull();
    expect(topUpError(10_000_000, 0)).toBeNull();
    expect(topUpError(99, 0)).toBe('Top up at least ₦100.');
    expect(topUpError(10_000_001, 0)).toBe('Top up at most ₦10,000,000.');
  });

  it('says how much more the wallet can hold', () => {
    // ₦9,999,000.50 in the wallet: room for ₦999 (whole naira, rounded down).
    expect(topUpError(999, 999_900_050)).toBeNull();
    expect(topUpError(1_000, 999_900_050)).toBe('Your wallet can hold up to ₦10,000,000. You can add up to ₦999.');
    expect(topUpError(100, 999_995_000)).toBe('Your wallet is full. It can hold up to ₦10,000,000.');
  });
});

it('shows money in and out with a sign, and the account number in groups', () => {
  expect(formatSignedMoney(2_000_000)).toBe('+₦20,000');
  expect(formatSignedMoney(-1_666_666)).toBe('−₦16,666.66');
  expect(formatAccountNumber('9912345678')).toBe('9912 345 678');
  expect(formatAccountNumber('12')).toBe('12');
  expect(TOP_UP_LIMITS_LINE).toBe('₦100 to ₦10,000,000 per top-up. Your wallet holds up to ₦10,000,000.');
});
