// Test data shaped like the API's post responses.
import type { MyPostsPage, OffersPage, OfferSummary, Post, PostSummary } from '../src/features/post/post-api';

export const photoUrl = 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg';

export function postSummary(id: string, changes: Partial<PostSummary> = {}): PostSummary {
  return {
    id,
    category: 'Grocery (food stuffs)',
    budgetAmount: 5_000_000,
    currency: 'NGN',
    paymentType: 'TWO_INSTALMENTS',
    deliveryAddress: 'National Theatre, Iganmu, Lagos',
    status: 'OPEN',
    itemCount: 4,
    createdAt: '2026-12-28T13:24:00.000Z',
    ...changes,
  };
}

export function postsPage(posts: PostSummary[], changes: Partial<MyPostsPage> = {}): MyPostsPage {
  return { posts, page: 1, limit: 20, total: posts.length, totalPages: posts.length ? 1 : 0, ...changes };
}

export function fullPost(changes: Partial<Post> = {}): Post {
  return {
    id: 'p1',
    category: 'Grocery (food stuffs)',
    note: 'Help me blend the pepper all together.',
    budgetAmount: 5_000_000,
    currency: 'NGN',
    paymentType: 'TWO_INSTALMENTS',
    instalments: [
      { position: 1, amount: 2_500_000 },
      { position: 2, amount: 2_500_000 },
    ],
    deliveryAddress: 'National Theatre, Iganmu, Lagos',
    status: 'OPEN',
    items: [
      { id: 'i1', name: 'Tomatoes', imageUrl: photoUrl, position: 0 },
      { id: 'i2', name: 'Titus fish', imageUrl: null, position: 1 },
    ],
    createdAt: '2026-12-28T13:24:00.000Z',
    ...changes,
  };
}

export function offerSummary(id: string, changes: Partial<OfferSummary> = {}): OfferSummary {
  return {
    id,
    priceAmount: 4_850_000,
    currency: 'NGN',
    status: 'PENDING',
    createdAt: '2026-12-28T15:02:00.000Z',
    conversationId: `c-${id}`,
    shopper: { id: `u-${id}`, name: 'Adamu G.', avatarUrl: null },
    ...changes,
  };
}

export function offersPage(offers: OfferSummary[], changes: Partial<OffersPage> = {}): OffersPage {
  return { offers, page: 1, limit: 20, total: offers.length, totalPages: offers.length ? 1 : 0, ...changes };
}
