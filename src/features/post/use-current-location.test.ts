import { formatPlace } from './use-current-location';

it('builds a readable address from the geocoder parts', () => {
  expect(
    formatPlace({ streetNumber: '12', street: 'Admiralty Way', district: 'Lekki Phase 1', city: 'Lagos', region: 'Lagos' }),
  ).toBe('12 Admiralty Way, Lekki Phase 1, Lagos');
});

it('falls back to the place name and the subregion', () => {
  expect(formatPlace({ name: 'Ikeja City Mall', subregion: 'Ikeja', region: 'Lagos' })).toBe(
    'Ikeja City Mall, Ikeja, Lagos',
  );
});

it('returns null when there is nothing to show', () => {
  expect(formatPlace({})).toBeNull();
});

it('keeps to the 200 characters the API accepts', () => {
  expect(formatPlace({ street: 'x'.repeat(250) })).toHaveLength(200);
});
