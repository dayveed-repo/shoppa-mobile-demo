/** Same limits and wording as the API (backend src/posts/posts.schemas.ts). */
export const ITEM_NAME_MAX = 80;
export const ITEMS_MAX = 50;
export const NOTE_MAX = 250;

export const postMessages = {
  itemName: 'Enter the item name.',
  itemNameLong: `Item names can be at most ${ITEM_NAME_MAX} characters.`,
  itemsFull: `A list can have at most ${ITEMS_MAX} items.`,
  photosPending: 'Retry or remove the photos that didn’t upload.',
} as const;

export function itemNameError(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return postMessages.itemName;
  if (trimmed.length > ITEM_NAME_MAX) return postMessages.itemNameLong;
  return null;
}
