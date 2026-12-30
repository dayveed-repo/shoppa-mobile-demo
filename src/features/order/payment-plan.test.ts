import { completedOrder, order } from '../../../test/order-fixtures';

import {
  canToggle,
  formatDueDate,
  lagosDay,
  orderLine,
  paidTag,
  payButtonLabel,
  paymentStatusLine,
  planPayments,
  selectedTotal,
  toggleCount,
  unpaidPayments,
} from './payment-plan';

describe('planPayments', () => {
  it('splits the offer price like the API: extra kobo on the last, a week apart from today in Lagos', () => {
    const plan = planPayments(5_000_000, 'THREE_INSTALMENTS', new Date('2026-12-29T10:00:00Z'));
    expect(plan).toEqual([
      { position: 1, amount: 1_666_666, dueOn: '2026-12-29', paidAt: null },
      { position: 2, amount: 1_666_666, dueOn: '2027-01-05', paidAt: null },
      { position: 3, amount: 1_666_668, dueOn: '2027-01-12', paidAt: null },
    ]);
    expect(plan.reduce((sum, p) => sum + p.amount, 0)).toBe(5_000_000);
  });

  it('is one payment for a full payment, and uses the Lagos day near midnight', () => {
    expect(planPayments(5_000_000, 'FULL', new Date('2026-12-31T23:30:00Z'))).toEqual([
      { position: 1, amount: 5_000_000, dueOn: '2027-01-01', paidAt: null },
    ]);
    expect(lagosDay(new Date('2026-12-31T22:59:00Z'))).toBe('2026-12-31');
  });
});

it('reads due dates as dates', () => {
  expect(formatDueDate('2027-01-05')).toBe('5 Jan 2027');
  expect(formatDueDate('2027-01-05', false)).toBe('5 Jan');
  expect(formatDueDate('nope')).toBe('');
});

describe('the in-order picker', () => {
  it('always keeps the first ticked', () => {
    expect(canToggle(1, 0, 3)).toBe(false);
    expect(toggleCount(1, 0, 3)).toBe(1);
  });

  it('adds only the next one and takes off only the last ticked', () => {
    expect(toggleCount(1, 1, 3)).toBe(2);
    expect(toggleCount(1, 2, 3)).toBe(1); // can't skip the 2nd
    expect(toggleCount(2, 2, 3)).toBe(3);
    expect(toggleCount(3, 1, 3)).toBe(3); // can't untick the middle
    expect(toggleCount(3, 2, 3)).toBe(2);
    expect(toggleCount(2, 1, 3)).toBe(1);
  });

  it('works on what is left of an order', () => {
    expect(canToggle(1, 1, 2)).toBe(true);
    expect(canToggle(2, 2, 2)).toBe(false);
  });

  it('adds up the ticked ones and says so on the button', () => {
    const plan = planPayments(5_000_000, 'THREE_INSTALMENTS', new Date('2026-12-29T10:00:00Z'));
    expect(payButtonLabel(selectedTotal(plan, 1), 1, 3)).toBe('Pay ₦16,666.66 now');
    expect(payButtonLabel(selectedTotal(plan, 2), 2, 3)).toBe('Pay ₦33,333.32 (2 payments) now');
    expect(payButtonLabel(selectedTotal(plan, 3), 3, 3)).toBe('Pay ₦50,000 (all 3) now');
    expect(payButtonLabel(5_000_000, 1, 1)).toBe('Pay ₦50,000 now');
  });
});

describe('order words', () => {
  it('sums up the order in one line', () => {
    expect(orderLine(order())).toBe('Order · 1 of 3 paid · next due 5 Jan');
    const allPaid = order({ payments: order().payments.map((p) => ({ ...p, paidAt: '2026-12-30T09:00:00Z' })) });
    expect(orderLine(allPaid)).toBe('Order · All 3 paid');
    expect(
      orderLine(
        order({
          paymentType: 'FULL',
          payments: [{ position: 1, amount: 5_000_000, dueOn: '2026-12-29', paidAt: '2026-12-29T10:00:00Z' }],
        }),
      ),
    ).toBe('Order · Paid');
    expect(orderLine(completedOrder())).toBe('Order · Completed');
    expect(paidTag(order())).toBe('1 of 3 paid');
    expect(paidTag(completedOrder())).toBe('Completed');
  });

  it('says what each payment is waiting for', () => {
    const [first, second] = order().payments;
    expect(paymentStatusLine(first, order())).toMatch(/^Paid \d{1,2} Dec · held by Shoppa$/);
    expect(paymentStatusLine(second, order())).toBe('Due 5 Jan 2027');
    expect(paymentStatusLine(completedOrder().payments[0], completedOrder())).toMatch(/^Paid \d{1,2} Dec$/);
    expect(unpaidPayments(order()).map((p) => p.position)).toEqual([2, 3]);
  });
});
