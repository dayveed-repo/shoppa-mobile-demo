/** Same limits and wording as the API (backend src/addresses/addresses.schemas.ts). */
export const ADDRESS_MIN = 5;
export const ADDRESS_MAX = 200;

export const addressMessages = {
  empty: 'Enter the address.',
  tooShort: `The address needs at least ${ADDRESS_MIN} characters.`,
  tooLong: `The address can be at most ${ADDRESS_MAX} characters.`,
  repeat: 'You’ve already saved this address.',
} as const;

/** Trimmed, with every run of spaces and line breaks as one space, as the API saves it. */
export const tidyAddress = (value: string) => value.trim().replace(/\s+/g, ' ');

/** The field's error, or null when the API would accept it. */
export function addressError(value: string): string | null {
  const address = tidyAddress(value);
  if (!address) return addressMessages.empty;
  if (address.length < ADDRESS_MIN) return addressMessages.tooShort;
  if (address.length > ADDRESS_MAX) return addressMessages.tooLong;
  return null;
}
