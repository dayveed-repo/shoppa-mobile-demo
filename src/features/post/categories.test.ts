import { CATEGORIES, CATEGORY_CHIPS } from './categories';

it('lists the Figma categories, each at most 60 characters (the API limit)', () => {
  expect(CATEGORIES).toHaveLength(8);
  for (const category of CATEGORIES) expect(category.length).toBeLessThanOrEqual(60);
});

it('points every Post tab chip at a real category', () => {
  for (const chip of CATEGORY_CHIPS) expect(CATEGORIES).toContain(chip.category);
});
