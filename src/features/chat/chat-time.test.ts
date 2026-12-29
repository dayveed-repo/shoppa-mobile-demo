import { bubbleTime, chatDayLabel, chatListTime, isSameDay } from './chat-time';

// Local times, so the tests read the same in any time zone.
const now = new Date(2026, 11, 29, 15, 0);
const at = (year: number, month: number, day: number, hour = 0, minute = 0, second = 0) =>
  new Date(year, month, day, hour, minute, second).toISOString();

describe('chatListTime', () => {
  it.each([
    [at(2026, 11, 29, 14, 59, 30), 'now'],
    [at(2026, 11, 29, 14, 55), '5m'],
    [at(2026, 11, 29, 14, 1), '59m'],
    [at(2026, 11, 29, 14, 0), '1h'],
    [at(2026, 11, 29, 0, 5), '14h'],
    [at(2026, 11, 28, 23, 50), 'Yesterday'],
    [at(2026, 11, 27, 9, 0), '27 Dec'],
    [at(2026, 0, 3, 9, 0), '3 Jan'],
    [at(2025, 11, 28, 9, 0), '28 Dec 2025'],
  ])('%s → %s', (iso, label) => {
    expect(chatListTime(iso, now)).toBe(label);
  });

  it('says "now" for a time a little ahead of the phone clock', () => {
    expect(chatListTime(at(2026, 11, 29, 15, 1), now)).toBe('now');
  });

  it('gives nothing for a bad date', () => {
    expect(chatListTime('nope', now)).toBe('');
  });
});

it('shows bubble times on a 24-hour clock', () => {
  expect(bubbleTime(at(2026, 11, 29, 14, 50))).toBe('14:50');
  expect(bubbleTime(at(2026, 11, 29, 9, 5))).toBe('09:05');
});

it.each([
  [at(2026, 11, 29, 8, 0), 'Today'],
  [at(2026, 11, 28, 23, 0), 'Yesterday'],
  [at(2026, 11, 27, 8, 0), '27 Dec 2026'],
])('labels the day of %s as %s', (iso, label) => {
  expect(chatDayLabel(iso, now)).toBe(label);
});

it('tells whether two times are on the same day', () => {
  expect(isSameDay(at(2026, 11, 29, 0, 1), at(2026, 11, 29, 23, 59))).toBe(true);
  expect(isSameDay(at(2026, 11, 28, 23, 59), at(2026, 11, 29, 0, 1))).toBe(false);
});
