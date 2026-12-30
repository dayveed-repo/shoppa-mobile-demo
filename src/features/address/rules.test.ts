import { ADDRESS_MAX, addressError, addressMessages, tidyAddress } from './rules';

it('tidies spaces and line breaks like the API', () => {
  expect(tidyAddress('  12  Allen\n Avenue,\tIkeja ')).toBe('12 Allen Avenue, Ikeja');
});

it('asks for the address when empty or only spaces', () => {
  expect(addressError('')).toBe(addressMessages.empty);
  expect(addressError('   \n ')).toBe(addressMessages.empty);
});

it('needs 5 to 200 characters after tidying', () => {
  expect(addressError('Ikej')).toBe(addressMessages.tooShort);
  expect(addressError('Ikeja')).toBeNull();
  expect(addressError('a'.repeat(ADDRESS_MAX))).toBeNull();
  expect(addressError('a'.repeat(ADDRESS_MAX + 1))).toBe(addressMessages.tooLong);
  expect(addressError(`${'a'.repeat(100)}     ${'b'.repeat(99)}`)).toBeNull();
});
