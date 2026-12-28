import { formatPostDate } from './format-date';

// Built from local time, so the tests pass in any time zone.
const at = (...parts: [number, number, number, number, number]) => new Date(...parts).toISOString();

it('shows the full date and 24-hour time', () => {
  expect(formatPostDate(at(2026, 11, 28, 14, 24))).toBe('28 Dec 2026, 14:24');
});

it('pads hours and minutes but not the day', () => {
  expect(formatPostDate(at(2026, 0, 3, 9, 5))).toBe('3 Jan 2026, 09:05');
  expect(formatPostDate(at(2025, 6, 1, 0, 0))).toBe('1 Jul 2025, 00:00');
});

it('shows nothing for a bad date', () => {
  expect(formatPostDate('not a date')).toBe('');
});
