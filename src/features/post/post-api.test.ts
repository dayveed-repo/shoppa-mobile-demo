import { api } from '@/lib/api';

import { fetchMyPost, fetchMyPosts, fetchPostOffers, postKeys, toCreatePostBody } from './post-api';
import { emptyDraft, newItem } from './post-draft';

const finished = {
  ...emptyDraft,
  category: 'Food',
  note: '  Blend the pepper.  ',
  budget: 50_000,
  paymentType: 'TWO_INSTALMENTS' as const,
  address: 'National Theatre, Iganmu, Lagos',
  items: [
    { ...newItem('Tomatoes'), imageUrl: 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg', upload: 'done' as const },
    newItem('Rice'),
  ],
};

it('sends the draft the way the API wants it', () => {
  expect(toCreatePostBody(finished)).toEqual({
    category: 'Food',
    note: 'Blend the pepper.',
    budget: 50_000,
    paymentType: 'TWO_INSTALMENTS',
    deliveryAddress: 'National Theatre, Iganmu, Lagos',
    items: [
      { name: 'Tomatoes', imageUrl: 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg' },
      { name: 'Rice' },
    ],
  });
});

it('refuses an unfinished draft', () => {
  expect(() => toCreatePostBody({ ...finished, address: null })).toThrow('not finished');
});

afterEach(() => jest.restoreAllMocks());

afterEach(() => jest.restoreAllMocks());

it('asks for a page of every post with no status', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue({ posts: [] });
  await fetchMyPosts({ filter: 'ALL', page: 1 });
  expect(request).toHaveBeenCalledWith({ path: '/me/posts?page=1&limit=20' });
});

it('adds the status for a filter', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue({ posts: [] });
  await fetchMyPosts({ filter: 'COMPLETED', page: 3 });
  expect(request).toHaveBeenCalledWith({ path: '/me/posts?page=3&limit=20&status=COMPLETED' });
});

it('opens one post and returns it unwrapped', async () => {
  const post = { id: 'p1' };
  const request = jest.spyOn(api, 'request').mockResolvedValue({ post });
  await expect(fetchMyPost('p1')).resolves.toBe(post);
  expect(request).toHaveBeenCalledWith({ path: '/me/posts/p1' });
});

it('keeps every post key under one root', () => {
  expect(postKeys.myList('OPEN').slice(0, 1)).toEqual(postKeys.all);
  expect(postKeys.detail('p1').slice(0, 1)).toEqual(postKeys.all);
  expect(postKeys.myList('ALL')).not.toEqual(postKeys.myList('OPEN'));
  expect(postKeys.myList('OPEN').slice(0, 2)).toEqual(postKeys.mine);
  expect(postKeys.offers('p1').slice(0, 3)).toEqual(postKeys.detail('p1'));
});

it('asks for a page of a post’s offers', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue({ offers: [] });
  await fetchPostOffers({ postId: 'p1', page: 2 });
  expect(request).toHaveBeenCalledWith({ path: '/me/posts/p1/offers?page=2&limit=20' });
});
