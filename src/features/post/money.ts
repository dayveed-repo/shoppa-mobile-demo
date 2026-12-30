/**
 * Money for posts. Amounts are whole numbers in the currency's smallest unit
 * (kobo for NGN), matching the API's `budgetAmount` and instalment `amount`.
 * The split mirrors the backend's src/posts/money.ts; the API's answer is the record.
 */
export type Currency = 'NGN';

export type PaymentType = 'FULL' | 'TWO_INSTALMENTS' | 'THREE_INSTALMENTS';

export const POST_CURRENCY: Currency = 'NGN';

const MINOR_PER_MAJOR = 100;

/** Whole naira, same limits as the API. */
export const BUDGET_LIMITS = { min: 1, max: 10_000_000 } as const;

const SYMBOL: Record<Currency, string> = { NGN: '₦' };

/** 50000 → "50,000". */
function group(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 5000000 kobo → "₦50,000"; 1666667 → "₦16,666.67" (kobo only when there are some). */
export function formatMoney(amount: number, currency: Currency = POST_CURRENCY): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amount));
  const major = Math.floor(abs / MINOR_PER_MAJOR);
  const minor = abs % MINOR_PER_MAJOR;
  return `${sign}${SYMBOL[currency]}${group(String(major))}${minor ? `.${String(minor).padStart(2, '0')}` : ''}`;
}

/** Whole naira → kobo. */
export function toMinorUnits(major: number): number {
  return major * MINOR_PER_MAJOR;
}

/** What the buyer typed → whole naira, or null when empty. Digits only; 9 at most. */
export function parseBudget(text: string): number | null {
  const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9);
  return digits ? Number(digits) : null;
}

/** Whole naira → the field's text ("50,000"). */
export function formatBudgetInput(budget: number | null): string {
  return budget === null ? '' : group(String(budget));
}

export const budgetMessages = {
  min: 'Enter a budget of at least ₦1.',
  max: 'Your budget can be at most ₦10,000,000.',
} as const;

/** Null when the budget is fine or not entered yet. */
export function budgetError(budget: number | null): string | null {
  if (budget === null) return null;
  if (budget < BUDGET_LIMITS.min) return budgetMessages.min;
  if (budget > BUDGET_LIMITS.max) return budgetMessages.max;
  return null;
}

export const PAYMENT_COUNT: Record<PaymentType, number> = { FULL: 1, TWO_INSTALMENTS: 2, THREE_INSTALMENTS: 3 };

/** Design's spelling. */
export const PAYMENT_TYPE_LABEL: Record<PaymentType, string> = {
  FULL: 'Full payment',
  TWO_INSTALMENTS: '2 Instalments',
  THREE_INSTALMENTS: '3 Instalments',
};

export function paymentTypeFor(count: 2 | 3): PaymentType {
  return count === 2 ? 'TWO_INSTALMENTS' : 'THREE_INSTALMENTS';
}

/**
 * Equal parts that add up exactly: each rounded down, the last takes what's
 * left (the API's rule since 2026-12-29; posts made before keep their stored
 * split, which the API returns).
 */
export function splitAmount(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  return Array.from({ length: parts }, (_, index) => (index === parts - 1 ? total - base * (parts - 1) : base));
}

const ORDINALS = ['1st', '2nd', '3rd'];

/** "1st payment", "2nd payment"… */
export function paymentLabel(index: number): string {
  return `${ORDINALS[index] ?? `${index + 1}th`} payment`;
}
