import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import type { ImageFile } from '@/lib/pick-image';

import { CATEGORIES } from './categories';
import type { PaymentType } from './money';
import { ITEM_NAME_MAX } from './rules';

export type ItemUpload = 'none' | 'uploading' | 'done' | 'failed';

export type DraftItem = {
  id: string;
  name: string;
  /** The photo on the phone, shown in the row. */
  photo: ImageFile | null;
  /** Set once the photo is uploaded; this is what the post sends. */
  imageUrl: string | null;
  upload: ItemUpload;
  uploadError?: string | null;
};

/** What the buyer has entered so far. Memory only, never stored. */
export type PostDraft = {
  category: string | null;
  items: DraftItem[];
  note: string;
  /** Whole naira. */
  budget: number | null;
  paymentType: PaymentType | null;
  address: string | null;
};

export const emptyDraft: PostDraft = {
  category: null,
  items: [],
  note: '',
  budget: null,
  paymentType: null,
  address: null,
};

let lastItemId = 0;
export function newItemId(): string {
  lastItemId += 1;
  return `item-${lastItemId}`;
}

export function newItem(name: string, photo: ImageFile | null = null): DraftItem {
  return { id: newItemId(), name: name.trim(), photo, imageUrl: null, upload: photo ? 'uploading' : 'none' };
}

/** Where the Post tab started the flow: a category chip, or text typed in "What do you want to buy?". */
export type StartParams = { category?: string | string[]; item?: string | string[] };

export function initialDraft(params: StartParams): Partial<PostDraft> {
  const category = typeof params.category === 'string' ? params.category : undefined;
  const item = typeof params.item === 'string' ? params.item.trim().slice(0, ITEM_NAME_MAX) : '';
  return {
    category: category && (CATEGORIES as readonly string[]).includes(category) ? category : null,
    items: item ? [newItem(item)] : [],
  };
}

type PostDraftValue = {
  draft: PostDraft;
  update: (changes: Partial<PostDraft>) => void;
  addItem: (item: DraftItem) => void;
  updateItem: (id: string, changes: Partial<DraftItem>) => void;
  removeItem: (id: string) => void;
};

const PostDraftContext = createContext<PostDraftValue | null>(null);

/**
 * Lives in the create-post stack's layout, so the draft disappears when the
 * buyer leaves the flow.
 */
export function PostDraftProvider({ children, initial }: { children: ReactNode; initial?: Partial<PostDraft> }) {
  const [draft, setDraft] = useState<PostDraft>(() => ({ ...emptyDraft, ...initial }));
  const value = useMemo<PostDraftValue>(
    () => ({
      draft,
      update: (changes) => setDraft((current) => ({ ...current, ...changes })),
      addItem: (item) => setDraft((current) => ({ ...current, items: [...current.items, item] })),
      updateItem: (id, changes) =>
        setDraft((current) => ({
          ...current,
          items: current.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
        })),
      removeItem: (id) => setDraft((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) })),
    }),
    [draft],
  );
  return <PostDraftContext value={value}>{children}</PostDraftContext>;
}

export function usePostDraft(): PostDraftValue {
  const value = use(PostDraftContext);
  if (!value) throw new Error('usePostDraft must be used inside <PostDraftProvider>.');
  return value;
}
