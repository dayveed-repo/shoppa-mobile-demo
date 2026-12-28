import { initialsOf } from './shopper';

it('takes the first letter of the name and of the last initial', () => {
  expect(initialsOf('Adamu G.')).toBe('AG');
});

it('handles one word, extra spaces and lower case', () => {
  expect(initialsOf('tunde')).toBe('T');
  expect(initialsOf('  chioma   n. ')).toBe('CN');
});
