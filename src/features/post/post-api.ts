import { File } from 'expo-file-system';

import { api } from '@/lib/api';
import type { ImageFile } from '@/lib/pick-image';

import type { Currency, PaymentType } from './money';
import type { PostDraft } from './post-draft';

/**
 * Uploads one item photo as soon as its item is added (POST /uploads/item-images).
 * The post later sends the returned link. Like sign-up's photo, the part is an
 * expo-file-system File: SDK 58's fetch rejects the old { uri, name, type } object.
 */
export function uploadItemImage(photo: ImageFile) {
  const form = new FormData();
  form.append('image', new File(photo.uri) as unknown as Blob);
  return api.request<{ url: string }>({
    method: 'POST',
    path: '/uploads/item-images',
    body: form,
    timeoutMs: 60_000, // photo upload
  });
}

/** What POST /posts takes (backend src/posts/posts.schemas.ts). Budget in whole naira. */
export type CreatePostBody = {
  category: string;
  note: string;
  budget: number;
  paymentType: PaymentType;
  deliveryAddress: string;
  items: { name: string; imageUrl?: string }[];
};

/** What the API returns. Amounts are in the currency's smallest unit (kobo). */
export type Post = {
  id: string;
  category: string;
  note: string;
  budgetAmount: number;
  currency: Currency;
  paymentType: PaymentType;
  instalments: { position: number; amount: number }[];
  deliveryAddress: string;
  status: 'OPEN';
  items: { id: string; name: string; imageUrl: string | null; position: number }[];
  createdAt: string;
};

/** The finished draft as the API wants it. Throws if a step was skipped. */
export function toCreatePostBody(draft: PostDraft): CreatePostBody {
  if (!draft.category || draft.budget === null || !draft.paymentType || !draft.address) {
    throw new Error('The post draft is not finished.');
  }
  return {
    category: draft.category,
    note: draft.note.trim(),
    budget: draft.budget,
    paymentType: draft.paymentType,
    deliveryAddress: draft.address,
    items: draft.items.map((item) => (item.imageUrl ? { name: item.name, imageUrl: item.imageUrl } : { name: item.name })),
  };
}

export function createPost(body: CreatePostBody) {
  return api.request<Post>({ method: 'POST', path: '/posts', body });
}
