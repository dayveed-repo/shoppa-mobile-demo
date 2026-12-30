import { transaction } from '../../../test/order-fixtures';

import { groupByMonth, monthLabel, transactionTime } from './transaction-groups';

// Local times, so the checks hold in any time zone.
const at = (y: number, m: number, d: number, h = 14, min = 24) => new Date(y, m, d, h, min).toISOString();

it('heads each month and dates each row as in Figma', () => {
  expect(monthLabel(at(2026, 11, 29))).toBe('DECEMBER 2026');
  expect(transactionTime(at(2026, 11, 29, 14, 4))).toBe('29 Dec, 2026 14:04');
  expect(transactionTime('nope')).toBe('');
});

it('splits the history into months, newest first, keeping the order', () => {
  const sections = groupByMonth([
    transaction('t1', { createdAt: at(2027, 0, 2) }),
    transaction('t2', { createdAt: at(2026, 11, 29) }),
    transaction('t3', { createdAt: at(2026, 11, 12) }),
  ]);
  expect(sections.map((s) => [s.title, s.data.map((t) => t.id)])).toEqual([
    ['JANUARY 2027', ['t1']],
    ['DECEMBER 2026', ['t2', 't3']],
  ]);
  expect(groupByMonth([])).toEqual([]);
});
