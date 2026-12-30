// Test data in the shapes the wallet and order API returns.
import type { Order } from '../src/features/order/order-api';
import type { TransactionsPage, Wallet, WalletTransaction } from '../src/features/wallet/wallet-api';

export function wallet(changes: Partial<Wallet> = {}): Wallet {
  return {
    balanceAmount: 6_046_000,
    currency: 'NGN',
    maxBalanceAmount: 1_000_000_000,
    account: { bankName: 'Shoppa Demo', number: '9912345678' },
    ...changes,
  };
}

export function transaction(id: string, changes: Partial<WalletTransaction> = {}): WalletTransaction {
  return {
    id,
    kind: 'TOP_UP',
    title: 'Wallet top-up',
    amount: 2_000_000,
    balanceAfter: 2_000_000,
    orderId: null,
    createdAt: '2026-12-29T13:10:00.000Z',
    ...changes,
  };
}

export function transactionsPage(
  transactions: WalletTransaction[],
  paging: Partial<Omit<TransactionsPage, 'transactions'>> = {},
): TransactionsPage {
  return {
    transactions,
    page: 1,
    limit: 20,
    total: transactions.length,
    totalPages: transactions.length ? 1 : 0,
    ...paging,
  };
}

/** A ₦50,000 order in 3 payments for chat c1, the 1st paid on 29 Dec 2026. */
export function order(changes: Partial<Order> = {}): Order {
  return {
    id: 'ord1',
    postId: 'p1',
    offerId: 'o1',
    conversationId: 'c1',
    status: 'ACTIVE',
    priceAmount: 5_000_000,
    currency: 'NGN',
    paymentType: 'THREE_INSTALMENTS',
    heldAmount: 1_666_666,
    paidAmount: 1_666_666,
    leftAmount: 3_333_334,
    payments: [
      { position: 1, amount: 1_666_666, dueOn: '2026-12-29', paidAt: '2026-12-29T10:00:00.000Z' },
      { position: 2, amount: 1_666_666, dueOn: '2027-01-05', paidAt: null },
      { position: 3, amount: 1_666_668, dueOn: '2027-01-12', paidAt: null },
    ],
    completedAt: null,
    createdAt: '2026-12-29T10:00:00.000Z',
    ...changes,
  };
}

/** The same order with every payment paid and delivery confirmed. */
export function completedOrder(changes: Partial<Order> = {}): Order {
  const base = order();
  return order({
    status: 'COMPLETED',
    heldAmount: 0,
    paidAmount: 5_000_000,
    leftAmount: 0,
    payments: base.payments.map((p) => ({ ...p, paidAt: '2026-12-30T09:00:00.000Z' })),
    completedAt: '2026-12-30T09:00:00.000Z',
    ...changes,
  });
}
