import { useRouter } from 'expo-router';

import type { Category } from './categories';

export type StartPostInput = {
  /** Chosen from a category chip. */
  category?: Category;
  /** Typed in "What do you want to buy?": becomes the first item. */
  firstItem?: string;
};

/** Starts the create-post flow from the Post tab, on the category step. */
export function useStartPost() {
  const router = useRouter();
  return (input: StartPostInput = {}) => {
    const params: Record<string, string> = {};
    if (input.category) params.category = input.category;
    const item = input.firstItem?.trim();
    if (item) params.item = item;
    router.push({ pathname: '/create-post/category', params });
  };
}
