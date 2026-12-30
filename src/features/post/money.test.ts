import {
  budgetError,
  formatBudgetInput,
  formatMoney,
  parseBudget,
  paymentLabel,
  paymentTypeFor,
  splitAmount,
  toMinorUnits,
} from './money';

describe('formatMoney', () => {
  it('shows naira with grouping and kobo only when there are some', () => {
    expect(formatMoney(5_000_000)).toBe('₦50,000');
    expect(formatMoney(1_666_667)).toBe('₦16,666.67');
    expect(formatMoney(105)).toBe('₦1.05');
    expect(formatMoney(1_000_000_000)).toBe('₦10,000,000');
    expect(formatMoney(0)).toBe('₦0');
  });
});

describe('budget input', () => {
  it('keeps digits only, drops leading zeros and caps the length', () => {
    expect(parseBudget('50,000')).toBe(50_000);
    expect(parseBudget('₦ 1 2 3')).toBe(123);
    expect(parseBudget('007')).toBe(7);
    expect(parseBudget('0')).toBe(0);
    expect(parseBudget('')).toBeNull();
    expect(parseBudget('abc')).toBeNull();
    expect(parseBudget('12345678901')).toBe(123_456_789);
  });

  it('formats what was typed with commas', () => {
    expect(formatBudgetInput(50_000)).toBe('50,000');
    expect(formatBudgetInput(null)).toBe('');
  });

  it('accepts ₦1 to ₦10,000,000', () => {
    expect(budgetError(null)).toBeNull();
    expect(budgetError(1)).toBeNull();
    expect(budgetError(10_000_000)).toBeNull();
    expect(budgetError(0)).toBe('Enter a budget of at least ₦1.');
    expect(budgetError(10_000_001)).toBe('Your budget can be at most ₦10,000,000.');
  });

  it('converts naira to kobo', () => {
    expect(toMinorUnits(50_000)).toBe(5_000_000);
  });
});

describe('instalments', () => {
  it('splits exactly, with leftover kobo on the earliest payments', () => {
    expect(splitAmount(5_000_000, 2)).toEqual([2_500_000, 2_500_000]);
    expect(splitAmount(5_000_000, 3)).toEqual([1_666_666, 1_666_666, 1_666_668]);
    expect(splitAmount(100, 3)).toEqual([33, 33, 34]);
    for (const parts of [2, 3]) {
      expect(splitAmount(123_457, parts).reduce((a, b) => a + b, 0)).toBe(123_457);
    }
  });

  it('names the payments and the payment type', () => {
    expect([0, 1, 2].map(paymentLabel)).toEqual(['1st payment', '2nd payment', '3rd payment']);
    expect(paymentTypeFor(2)).toBe('TWO_INSTALMENTS');
    expect(paymentTypeFor(3)).toBe('THREE_INSTALMENTS');
  });
});
