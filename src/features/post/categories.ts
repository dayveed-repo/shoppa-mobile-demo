import type { IconName } from '@/components/ui/Icon';

/**
 * Categories a buyer can pick, as in Figma. Sent to the API as plain text, so
 * this list can change without an API release (prompts/03-create-post.md).
 */
export const CATEGORIES = [
  'Grocery (food stuffs)',
  'Electronics',
  'Vehicles/ Parts',
  'Home Appliances',
  'Cooking Utensils',
  'Building Materials',
  'Food',
  'Others',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Shortcuts on the Post tab: each starts a post with its category chosen. */
export const CATEGORY_CHIPS: {
  label: string;
  icon: IconName;
  category: Category;
}[] = [
  { label: 'Food Stuffs', icon: 'orange', category: 'Grocery (food stuffs)' },
  { label: 'Electronic Devices', icon: 'devices', category: 'Electronics' },
];
