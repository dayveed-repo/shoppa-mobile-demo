import type { Category } from './categories';

export type StartPostInput = {
  /** Chosen from a category chip. */
  category?: Category;
  /** Typed in "What do you want to buy?": becomes the first item. */
  firstItem?: string;
};

/**
 * Starts the create-post flow from the Post tab. The flow's screens arrive in
 * the next step (prompts/03-create-post.md, step 3); until then this records
 * nothing and goes nowhere.
 */
export function useStartPost() {
  return (_input: StartPostInput = {}) => undefined;
}
