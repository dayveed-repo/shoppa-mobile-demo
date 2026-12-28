import { fireEvent, screen, within } from 'expo-router/testing-library';

import { formatPostDate } from '@/features/post/format-date';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { fullPost } from '../../../../../test/post-fixtures';

afterEach(() => jest.restoreAllMocks());

async function openPost(answer: () => unknown) {
  stubApi({ '/users/me': () => ({ user }), '/me/posts/p1': answer });
  await renderAuthApp({ signedIn: true, initialUrl: '/my-posts/p1' });
}

it('shows the summary, the details line and an empty Offers area', async () => {
  await openPost(() => ({ post: fullPost() }));

  expect(await screen.findByText('Your post')).toBeOnTheScreen();
  expect(screen.getByText('Grocery (food stuffs)')).toHaveProp('numberOfLines', 1);
  expect(screen.getByTestId('post-budget')).toHaveTextContent('₦50,000');
  expect(screen.getByTestId('post-details-line')).toHaveTextContent(
    `2 items · 2 Instalments · ${formatPostDate('2026-12-28T13:24:00.000Z')}`,
  );
  expect(screen.getByTestId('status-OPEN')).toBeOnTheScreen();
  expect(screen.getByText('Offers')).toBeOnTheScreen();
  expect(within(screen.getByTestId('offers-empty')).getByText('No offers yet')).toBeOnTheScreen();
});

it('opens the full details: items, note, budget with its split, address', async () => {
  await openPost(() => ({ post: fullPost() }));
  await fireEvent.press(await screen.findByTestId('view-full-details'));

  const sheet = await screen.findByTestId('full-details-sheet');
  expect(within(sheet).getByText('Your list')).toBeOnTheScreen();
  expect(within(sheet).getByText('Items (2)')).toBeOnTheScreen();
  expect(within(sheet).getByLabelText('Photo of Tomatoes')).toBeOnTheScreen();
  expect(within(sheet).getByText('Titus fish')).toBeOnTheScreen();
  expect(within(sheet).getByText('Help me blend the pepper all together.')).toBeOnTheScreen();
  expect(within(sheet).getByText('₦50,000 · 2 Instalments')).toBeOnTheScreen();
  expect(within(sheet).getByText('1st payment ₦25,000 · 2nd payment ₦25,000')).toBeOnTheScreen();
  expect(within(sheet).getByText('National Theatre, Iganmu, Lagos')).toBeOnTheScreen();
});

it('shows no split for a full payment', async () => {
  await openPost(() => ({ post: fullPost({ paymentType: 'FULL', instalments: [] }) }));
  await fireEvent.press(await screen.findByTestId('view-full-details'));
  const sheet = await screen.findByTestId('full-details-sheet');
  expect(within(sheet).getByText('₦50,000 · Full payment')).toBeOnTheScreen();
  expect(within(sheet).queryByText(/1st payment/)).toBeNull();
});

it('says the post was not found on a 404', async () => {
  await openPost(() => {
    throw apiError(404, 'Post not found.');
  });
  expect(await screen.findByText('Post not found')).toBeOnTheScreen();
  expect(screen.getByText('It may have been removed.')).toBeOnTheScreen();
});

it('offers Try again on other errors', async () => {
  let fail = true;
  await openPost(() => {
    if (fail) {
      fail = false;
      throw apiError(500, 'Server error');
    }
    return { post: fullPost() };
  });
  await fireEvent.press(await screen.findByText('Try again'));
  expect(await screen.findByText('Your post')).toBeOnTheScreen();
});
