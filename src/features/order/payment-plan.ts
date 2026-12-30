import { formatMoney, PAYMENT_COUNT, splitAmount, type Currency, type PaymentType } from '@/features/post/money';

import type { Order, OrderPayment } from './order-api';

/**
 * Order payments as the buyer sees them (prompts/08-wallet-payments.md):
 * the schedule, the in-order picker and the words around them. The API's
 * order is the record; `planPayments` only previews it before paying.
 */

const DAY_MS = 86_400_000;
/** Lagos is UTC+1 all year. */
const LAGOS_OFFSET_MS = 3_600_000;
/** Later payments are due a week apart. */
export const PAYMENT_DAYS_APART = 7;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Today's date in Lagos, as "2026-12-29". */
export function lagosDay(now: Date): string {
  return new Date(now.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Before an order exists: the payments paying the offer would make, like the
 * API's `planOrderPayments` (the post's payment type, leftover kobo on the
 * last, the 1st due today in Lagos and the rest a week apart).
 */
export function planPayments(priceAmount: number, paymentType: PaymentType, now = new Date()): OrderPayment[] {
  const start = Date.parse(`${lagosDay(now)}T00:00:00.000Z`);
  return splitAmount(priceAmount, PAYMENT_COUNT[paymentType]).map((amount, index) => ({
    position: index + 1,
    amount,
    dueOn: new Date(start + index * PAYMENT_DAYS_APART * DAY_MS).toISOString().slice(0, 10),
    paidAt: null,
  }));
}

/** "2027-01-05" → "5 Jan 2027", or "5 Jan" without the year. Read as a date, never shifted by time zone. */
export function formatDueDate(dueOn: string, withYear = true): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueOn);
  if (!match) return '';
  const [, year, month, day] = match;
  const dayMonth = `${Number(day)} ${MONTHS[Number(month) - 1]}`;
  return withYear ? `${dayMonth} ${year}` : dayMonth;
}

/** A moment as "29 Dec" in the phone's time zone. */
function shortDay(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export const unpaidPayments = (order: Pick<Order, 'payments'>) => order.payments.filter((p) => !p.paidAt);

/**
 * The in-order picker: of the payments left, the first `count` are ticked.
 * The first is always ticked, only the next one can be added, and only the
 * last ticked one can be taken off, so a payment is never skipped.
 * `index` counts from 0 among the payments left.
 */
export function canToggle(count: number, index: number, available: number): boolean {
  if (index === 0 || index >= available) return false;
  return index === count || index === count - 1;
}

/** The new count after tapping row `index` (unchanged when that row can't change). */
export function toggleCount(count: number, index: number, available: number): number {
  if (!canToggle(count, index, available)) return count;
  return index === count ? count + 1 : count - 1;
}

/** The first `count` amounts added up. */
export const selectedTotal = (payments: Pick<OrderPayment, 'amount'>[], count: number) =>
  payments.slice(0, count).reduce((sum, payment) => sum + payment.amount, 0);

/** "Pay ₦16,666.66 now", "Pay ₦33,333.32 (2 payments) now", "Pay ₦50,000 (all 3) now". */
export function payButtonLabel(total: number, count: number, available: number, currency: Currency = 'NGN'): string {
  let which = '';
  if (count > 1) which = count === available ? ` (all ${count})` : ` (${count} payments)`;
  return `Pay ${formatMoney(total, currency)}${which} now`;
}

/** The order bar: "Order · 1 of 3 paid · next due 5 Jan", "Order · All 3 paid", "Order · Paid", "Order · Completed". */
export function orderLine(order: Order): string {
  if (order.status === 'COMPLETED') return 'Order · Completed';
  const total = order.payments.length;
  const left = unpaidPayments(order);
  if (left.length === 0) return total === 1 ? 'Order · Paid' : `Order · All ${total} paid`;
  return `Order · ${total - left.length} of ${total} paid · next due ${formatDueDate(left[0].dueOn, false)}`;
}

/** "1 of 3 paid", "All 3 paid", "Paid", "Completed": the order sheet's tag. */
export function paidTag(order: Order): string {
  return orderLine(order)
    .replace(/^Order · /, '')
    .replace(/ · next due .*$/, '');
}

/** Under each payment in the order sheet. */
export function paymentStatusLine(payment: OrderPayment, order: Pick<Order, 'status'>): string {
  if (!payment.paidAt) return `Due ${formatDueDate(payment.dueOn)}`;
  return order.status === 'COMPLETED'
    ? `Paid ${shortDay(payment.paidAt)}`
    : `Paid ${shortDay(payment.paidAt)} · held by Shoppa`;
}
