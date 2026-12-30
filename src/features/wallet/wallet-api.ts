import { formatMoney, type Currency } from '@/features/post/money';
import { api } from '@/lib/api';

/** GET /me/wallet (backend `WalletResponse`). Amounts in kobo; only ever the user's own. */
export type Wallet = {
  balanceAmount: number;
  currency: Currency;
  maxBalanceAmount: number;
  /** A made-up "Shoppa Demo" account number, shown to its owner only. */
  account: { bankName: string; number: string };
};

export type WalletTransactionKind = 'TOP_UP' | 'PAYMENT' | 'PAYOUT';

/** One history row. `amount` is positive for money in, negative for money out. */
export type WalletTransaction = {
  id: string;
  kind: WalletTransactionKind;
  title: string;
  amount: number;
  balanceAfter: number;
  orderId: string | null;
  createdAt: string;
};

export type TransactionsPage = {
  transactions: WalletTransaction[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const TRANSACTIONS_PAGE_SIZE = 20;

/** The wallet and its history sit under ['wallet'], so one invalidation refreshes both. */
export const walletKeys = {
  all: ['wallet'] as const,
  transactions: ['wallet', 'transactions'] as const,
};

/** The user's wallet; the API makes it on first use. */
export function fetchWallet() {
  return api.request<{ wallet: Wallet }>({ path: '/me/wallet' }).then((res) => res.wallet);
}

/** One page of the wallet's history (GET /me/wallet/transactions), newest first. */
export function fetchTransactions({ page, limit = TRANSACTIONS_PAGE_SIZE }: { page: number; limit?: number }) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return api.request<TransactionsPage>({ path: `/me/wallet/transactions?${query.toString()}` });
}

/** Mock money in (POST /me/wallet/top-ups). `amount` is whole naira; a repeated `clientId` counts once. */
export function topUpWallet(body: { clientId: string; amount: number }) {
  return api.request<{ transaction: WalletTransaction; wallet: Wallet }>({
    method: 'POST',
    path: '/me/wallet/top-ups',
    body,
  });
}

/** Whole naira, the API's limits (backend WALLET_LIMITS). */
export const WALLET_LIMITS = { topUpMin: 100, topUpMax: 10_000_000, maxBalance: 10_000_000 } as const;

/** Quick amounts on the top-up sheet, whole naira. */
export const QUICK_TOP_UPS = [5_000, 10_000, 20_000, 50_000] as const;

const naira = (whole: number) => formatMoney(whole * 100);

/** Under the top-up amount: "₦100 to ₦10,000,000 per top-up. Your wallet holds up to ₦10,000,000." */
export const TOP_UP_LIMITS_LINE = `${naira(WALLET_LIMITS.topUpMin)} to ${naira(WALLET_LIMITS.topUpMax)} per top-up. Your wallet holds up to ${naira(WALLET_LIMITS.maxBalance)}.`;

/**
 * The same checks and words as the API, before sending: null when the amount
 * (whole naira) is fine or not entered yet. `balanceAmount` is in kobo.
 */
export function topUpError(amount: number | null, balanceAmount: number): string | null {
  if (amount === null) return null;
  if (amount < WALLET_LIMITS.topUpMin) return `Top up at least ${naira(WALLET_LIMITS.topUpMin)}.`;
  if (amount > WALLET_LIMITS.topUpMax) return `Top up at most ${naira(WALLET_LIMITS.topUpMax)}.`;
  const room = Math.floor((WALLET_LIMITS.maxBalance * 100 - balanceAmount) / 100);
  if (amount <= room) return null;
  return room < WALLET_LIMITS.topUpMin
    ? `Your wallet is full. It can hold up to ${naira(WALLET_LIMITS.maxBalance)}.`
    : `Your wallet can hold up to ${naira(WALLET_LIMITS.maxBalance)}. You can add up to ${naira(room)}.`;
}

/** "+₦20,000" for money in, "−₦16,666.66" for money out (a real minus sign). */
export function formatSignedMoney(amount: number, currency: Currency = 'NGN'): string {
  return `${amount < 0 ? '−' : '+'}${formatMoney(Math.abs(amount), currency)}`;
}

/** "9912345678" → "9912 345 678", as in the mockup. */
export function formatAccountNumber(number: string): string {
  return /^\d{10}$/.test(number) ? `${number.slice(0, 4)} ${number.slice(4, 7)} ${number.slice(7)}` : number;
}
