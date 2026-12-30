import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { newItem } from '@/features/post/post-draft';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { fullPost } from '../../../../../test/post-fixtures';

const photoUrl = 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg';

function draft(changes = {}) {
  return {
    category: 'Grocery (food stuffs)',
    note: '  Help me blend the pepper all together.  ',
    budget: 50_000,
    paymentType: 'TWO_INSTALMENTS' as const,
    address: 'National Theatre, Iganmu, Lagos',
    items: [{ ...newItem('Tomatoes'), imageUrl: photoUrl, upload: 'done' as const }, newItem('Titus fish')],
    ...changes,
  };
}

const post = { post: fullPost() };

afterEach(() => jest.restoreAllMocks());

async function openReview(changes = {}) {
  await renderAuthApp({ signedIn: true, initialUrl: '/create-post/review', postDraft: draft(changes) });
  await screen.findByText('Ready to get offers?');
}

it('shows everything the buyer entered', async () => {
  stubApi({});
  await openReview();
  expect(screen.getByText('Grocery (food stuffs)')).toBeOnTheScreen();
  expect(screen.getByText('Items (2)')).toBeOnTheScreen();
  expect(screen.getByText('Tomatoes')).toBeOnTheScreen();
  expect(screen.getByText('Titus fish')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Remove Tomatoes')).toBeNull();
  expect(screen.getByText('Help me blend the pepper all together.')).toBeOnTheScreen();
  expect(screen.getByText('₦50,000 · 2 Instalments')).toBeOnTheScreen();
  expect(screen.getByText('1st payment ₦25,000 · 2nd payment ₦25,000')).toBeOnTheScreen();
  expect(screen.getByText('National Theatre, Iganmu, Lagos')).toBeOnTheScreen();
});

it('says "Full payment" with no split for a full payment', async () => {
  stubApi({});
  await openReview({ paymentType: 'FULL' });
  expect(screen.getByText('₦50,000 · Full payment')).toBeOnTheScreen();
  expect(screen.queryByText(/1st payment/)).toBeNull();
});

it('posts the draft as JSON and shows the success screen', async () => {
  const request = stubApi({ '/posts': () => post, '/users/me': () => ({ user }) });
  await openReview();
  await fireEvent.press(screen.getByTestId('post-submit'));

  expect(await screen.findByText('Posted successfully!')).toBeOnTheScreen();
  expect(request).toHaveBeenCalledWith({
    method: 'POST',
    path: '/posts',
    body: {
      clientId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      category: 'Grocery (food stuffs)',
      note: 'Help me blend the pepper all together.',
      budget: 50_000,
      paymentType: 'TWO_INSTALMENTS',
      deliveryAddress: 'National Theatre, Iganmu, Lagos',
      items: [{ name: 'Tomatoes', imageUrl: photoUrl }, { name: 'Titus fish' }],
    },
  });
  expect(screen.getByText('Fund your escrow wallet and get your items')).toBeOnTheScreen();
  // flex-1 inside the centred list gave each line zero width on the phone.
  for (const step of ['Shoppers will make offers', 'Accept an offer', 'Fund your escrow wallet and get your items']) {
    expect(screen.getByText(step)).not.toHaveProp('className', expect.stringContaining('flex-1'));
  }
});

it('shows "Posting…" and ignores a second tap while it posts', async () => {
  let finish!: (value: unknown) => void;
  const request = stubApi({ '/posts': () => new Promise((resolve) => (finish = resolve)), '/users/me': () => ({ user }) });
  await openReview();
  await fireEvent.press(screen.getByTestId('post-submit'));
  expect(screen.getByText('Posting…')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('post-submit'));
  expect(request.mock.calls.filter(([call]) => call.path === '/posts')).toHaveLength(1);
  await act(async () => finish(post));
  expect(await screen.findByText('Posted successfully!')).toBeOnTheScreen();
});

it('shows the error above the button and lets the buyer try again, as the same post', async () => {
  let calls = 0;
  const request = stubApi({
    '/posts': () => {
      calls += 1;
      if (calls === 1) throw apiError(500, 'Internal server error');
      return post;
    },
    '/users/me': () => ({ user }),
  });
  await openReview();
  await fireEvent.press(screen.getByTestId('post-submit'));
  expect(await screen.findByText(/Something went wrong/)).toBeOnTheScreen();
  expect(calls).toBe(1);

  await fireEvent.press(screen.getByTestId('post-submit'));
  expect(await screen.findByText('Posted successfully!')).toBeOnTheScreen();
  // The API counts a repeated clientId once, so a lost answer can't make two posts.
  const ids = request.mock.calls.filter(([call]) => call.path === '/posts').map(([call]) => (call.body as { clientId: string }).clientId);
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
});

it('sends the buyer back to retry a photo the API refused', async () => {
  stubApi({
    '/posts': () => {
      throw apiError(400, 'Add the photo again.', { 'items.0.imageUrl': 'Add the photo again.' });
    },
  });
  await openReview();
  await fireEvent.press(screen.getByTestId('post-submit'));
  expect(
    await screen.findByText('The photo for Tomatoes didn’t go through. Go back to your items and tap Retry.'),
  ).toBeOnTheScreen();

  await fireEvent.press(screen.getByTestId('review-items'));
  expect(await screen.findByText('Add items')).toBeOnTheScreen();
  expect(screen.getByTestId('item-retry-Tomatoes')).toBeOnTheScreen();
});

it('the category chevron goes back to change it', async () => {
  stubApi({});
  await openReview();
  await fireEvent.press(screen.getByTestId('review-category'));
  expect(await screen.findByText('Start with a category')).toBeOnTheScreen();
});

it('"Go to my post" opens the new post from the cache, and Back reaches the Post tab', async () => {
  stubApi({
    '/posts': () => post,
    '/users/me': () => ({ user }),
    '/me/posts': () => ({ posts: [], page: 1, limit: 20, total: 1, totalPages: 1 }),
    '/me/posts/p1/offers': () => ({ offers: [], page: 1, limit: 20, total: 0, totalPages: 0 }),
  });
  await openReview();
  await fireEvent.press(screen.getByTestId('post-submit'));
  await fireEvent.press(await screen.findByTestId('go-to-post'));

  expect(await screen.findByText('Your post')).toBeOnTheScreen();
  expect(screen.queryByText('Posted successfully!')).toBeNull();
  // There's no stub for /me/posts/p1: the details come from the cache filled after posting.
  expect(screen.getByTestId('post-details-line')).toHaveTextContent(/^2 items · 2 Instalments/);

  await fireEvent.press(screen.getByTestId('back'));
  await waitFor(() => expect(screen.getByText('Post a request. Get your Shoppa.')).toBeOnTheScreen());
});

it('caches the new post and refreshes the post lists after posting', async () => {
  stubApi({ '/posts': () => post, '/users/me': () => ({ user }) });
  const { QueryClient } = jest.requireActual('@tanstack/react-query');
  const invalidate = jest.spyOn(QueryClient.prototype, 'invalidateQueries');
  const setData = jest.spyOn(QueryClient.prototype, 'setQueryData');

  await openReview();
  await fireEvent.press(screen.getByTestId('post-submit'));
  await screen.findByText('Posted successfully!');

  expect(setData).toHaveBeenCalledWith(['posts', 'detail', 'p1'], fullPost());
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['posts', 'mine'] });
});
