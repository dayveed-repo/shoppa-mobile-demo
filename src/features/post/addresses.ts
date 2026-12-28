/**
 * Five real public places the buyer can deliver to (approved in
 * prompts/03-create-post.md). "Add new address" searches only these; real
 * address search needs a paid API and is out of scope.
 */
export type FixedAddress = { id: string; label: string; address: string };

export const FIXED_ADDRESSES: readonly FixedAddress[] = [
  {
    id: 'ikeja-city-mall',
    label: 'Ikeja City Mall',
    address: 'Ikeja City Mall, 174/194 Obafemi Awolowo Way, Alausa, Ikeja, Lagos',
  },
  {
    id: 'the-palms',
    label: 'The Palms',
    address: 'The Palms Shopping Mall, 1 Bisola Durosinmi-Etti Drive, Lekki Phase 1, Lagos',
  },
  {
    id: 'eko-hotel',
    label: 'Eko Hotel',
    address: 'Eko Hotel & Suites, Plot 1415 Adetokunbo Ademola Street, Victoria Island, Lagos',
  },
  { id: 'national-theatre', label: 'National Theatre', address: 'National Theatre, Iganmu, Lagos' },
  {
    id: 'transcorp-hilton',
    label: 'Transcorp Hilton',
    address: 'Transcorp Hilton, 1 Aguiyi Ironsi Street, Maitama, Abuja',
  },
];

/** Every word typed must appear in the place's name or address. */
export function matchesQuery(text: string, query: string): boolean {
  const haystack = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function searchAddresses(query: string): FixedAddress[] {
  return FIXED_ADDRESSES.filter((place) => matchesQuery(`${place.label} ${place.address}`, query));
}
