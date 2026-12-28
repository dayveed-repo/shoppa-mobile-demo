import { FIXED_ADDRESSES, matchesQuery, searchAddresses } from './addresses';

it('has the five approved places', () => {
  expect(FIXED_ADDRESSES.map((place) => place.label)).toEqual([
    'Ikeja City Mall',
    'The Palms',
    'Eko Hotel',
    'National Theatre',
    'Transcorp Hilton',
  ]);
  for (const place of FIXED_ADDRESSES) expect(place.address.length).toBeLessThanOrEqual(200);
});

it('finds places by any words in their name or address, ignoring case', () => {
  expect(searchAddresses('lekki').map((place) => place.id)).toEqual(['the-palms']);
  expect(searchAddresses('LAGOS').length).toBe(4);
  expect(searchAddresses('victoria island').map((place) => place.id)).toEqual(['eko-hotel']);
  expect(searchAddresses('').length).toBe(5);
  expect(searchAddresses('kano')).toEqual([]);
});

it('needs every word to match', () => {
  expect(matchesQuery('12 Admiralty Way, Lekki', 'admiralty lekki')).toBe(true);
  expect(matchesQuery('12 Admiralty Way, Lekki', 'admiralty ikeja')).toBe(false);
});
