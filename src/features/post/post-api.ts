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
  /** Made once per post and reused on a retry, so a post sent twice is saved once. */
  clientId?: string;
  category: string;
  note: string;
  budget: number;
  paymentType: PaymentType;
  deliveryAddress: string;
  items: { name: string; imageUrl?: string }[];
};

/** Post statuses (backend PostStatus): IN_PROGRESS once an offer is paid, COMPLETED once delivery is confirmed. */
export type PostStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';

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
  status: PostStatus;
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

/** POST /posts answers `{ post }` (201, or 200 for a repeated `clientId`). */
export function createPost(body: CreatePostBody) {
  return api.request<{ post: Post }>({ method: 'POST', path: '/posts', body }).then((res) => res.post);
}

/** The My posts filter: a status, or every post. */
export type PostFilter = PostStatus | 'ALL';

/** One row of GET /me/posts (backend `toPostSummary`). Budget in the smallest unit. */
export type PostSummary = {
  id: string;
  category: string;
  budgetAmount: number;
  currency: Currency;
  paymentType: PaymentType;
  deliveryAddress: string;
  status: PostStatus;
  itemCount: number;
  createdAt: string;
};

export type MyPostsPage = {
  posts: PostSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const MY_POSTS_PAGE_SIZE = 20;

/** Everything about posts is cached under ['posts'], so one invalidation refreshes it all. */
export const postKeys = {
  all: ['posts'] as const,
  /** Every My posts list, whatever the filter. */
  mine: ['posts', 'mine'] as const,
  myList: (filter: PostFilter) => ['posts', 'mine', filter] as const,
  detail: (id: string) => ['posts', 'detail', id] as const,
  /** Under the post's own key, so refreshing a post can take its offers with it. */
  offers: (id: string) => ['posts', 'detail', id, 'offers'] as const,
};

/** One page of the buyer's own posts (GET /me/posts), newest first. */
export function fetchMyPosts({
  filter,
  page,
  limit = MY_POSTS_PAGE_SIZE,
}: {
  filter: PostFilter;
  page: number;
  limit?: number;
}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (filter !== 'ALL') query.set('status', filter);
  return api.request<MyPostsPage>({ path: `/me/posts?${query.toString()}` });
}

/** One of the buyer's own posts in full (GET /me/posts/:id). */
export function fetchMyPost(id: string) {
  return api.request<{ post: Post }>({ path: `/me/posts/${encodeURIComponent(id)}` }).then((res) => res.post);
}

/**
 * Offer statuses (backend OfferStatus): IN_PROGRESS once the buyer pays it,
 * DECLINED when they pay another offer on the post, COMPLETED once delivery is confirmed.
 */
export type OfferStatus = 'PENDING' | 'IN_PROGRESS' | 'DECLINED' | 'COMPLETED';

/** One offer on the buyer's post (backend `toOfferSummary`). Price in the smallest unit. */
export type OfferSummary = {
  id: string;
  priceAmount: number;
  currency: Currency;
  status: OfferStatus;
  createdAt: string;
  conversationId: string | null;
  /** `name` is first name and last initial ("Adamu G."); the API never sends more. */
  shopper: { id: string; name: string; avatarUrl: string | null };
};

export type OffersPage = {
  offers: OfferSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const OFFERS_PAGE_SIZE = 20;

/** One page of the offers on the buyer's own post (GET /me/posts/:id/offers), newest first. */
export function fetchPostOffers({
  postId,
  page,
  limit = OFFERS_PAGE_SIZE,
}: {
  postId: string;
  page: number;
  limit?: number;
}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return api.request<OffersPage>({ path: `/me/posts/${encodeURIComponent(postId)}/offers?${query.toString()}` });
}
