import type { Currency, PaymentType } from '@/features/post/money';
import type { Wallet } from '@/features/wallet/wallet-api';
import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';

export type OrderStatus = 'ACTIVE' | 'COMPLETED';

/** One payment of an order. `dueOn` is a Lagos date ("2027-01-05"); `paidAt` is null until paid. */
export type OrderPayment = {
  position: number;
  amount: number;
  dueOn: string;
  paidAt: string | null;
};

/** An order, as its buyer and its shopper see it (backend `OrderResponse`). Amounts in kobo. */
export type Order = {
  id: string;
  postId: string;
  offerId: string;
  conversationId: string | null;
  status: OrderStatus;
  priceAmount: number;
  currency: Currency;
  paymentType: PaymentType;
  /** Paid by the buyer and held by Shoppa until delivery is confirmed. */
  heldAmount: number;
  paidAmount: number;
  leftAmount: number;
  /** 1st payment first. */
  payments: OrderPayment[];
  completedAt: string | null;
  createdAt: string;
};

/** What paying and confirming answer: the order and the buyer's wallet after it. */
export type OrderResult = { order: Order; wallet: Wallet };

/** Socket event after every payment and confirmation (backend ChatEventsService). */
export type OrderUpdatedEvent = { conversationId: string; order: Order };

export const orderKeys = {
  detail: (id: string) => ['order', id] as const,
};

const orderPath = (id: string) => `/me/orders/${encodeURIComponent(id)}`;

/**
 * Pays the shopper's offer: makes the order and pays its first `count`
 * payments (POST /me/conversations/:id/order). Buyer only.
 */
export function payOffer(conversationId: string, body: { clientId: string; count: number }) {
  return api.request<OrderResult>({
    method: 'POST',
    path: `/me/conversations/${encodeURIComponent(conversationId)}/order`,
    body,
  });
}

/** Pays the next `count` unpaid payments, in order (POST /me/orders/:id/payments). */
export function payNext(orderId: string, body: { clientId: string; count: number }) {
  return api.request<OrderResult>({ method: 'POST', path: `${orderPath(orderId)}/payments`, body });
}

/** Pays whatever is left and releases the full price to the shopper (POST /me/orders/:id/confirm). */
export function confirmOrder(orderId: string, body: { clientId: string }) {
  return api.request<OrderResult>({ method: 'POST', path: `${orderPath(orderId)}/confirm`, body });
}

/** One order (GET /me/orders/:id), to its buyer or shopper. */
export function fetchOrder(id: string) {
  return api.request<{ order: Order }>({ path: orderPath(id) }).then((res) => res.order);
}

/** How much the wallet was short, from the API's 409 "Not enough in your wallet.". */
export function shortfallOf(error: unknown): number | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null;
  const body = error.body as { shortfallAmount?: unknown } | undefined;
  return typeof body?.shortfallAmount === 'number' && body.shortfallAmount > 0 ? body.shortfallAmount : null;
}
