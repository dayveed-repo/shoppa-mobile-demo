import { greeting } from './greeting';

const at = (hour: number, minute = 0) => new Date(2026, 11, 28, hour, minute);

it.each([
  [0, 'Good morning'],
  [11, 'Good morning'],
  [12, 'Good afternoon'],
  [16, 'Good afternoon'],
  [17, 'Good evening'],
  [23, 'Good evening'],
])('at %i:00 says %s', (hour, expected) => {
  expect(greeting(at(hour))).toBe(expected);
});

it('switches at noon and 5 pm exactly', () => {
  expect(greeting(at(11, 59))).toBe('Good morning');
  expect(greeting(at(16, 59))).toBe('Good afternoon');
});
