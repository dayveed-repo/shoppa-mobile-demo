import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { formatPostDate } from '@/features/post/format-date';
import type { ApiRequest } from '@/lib/api';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { fullPost, offersPage, postSummary, postsPage } from '../../../../../test/post-fixtures';

const mockStartPost = jest.fn();
jest.mock('@/features/post/start-post', () => ({
  useStartPost: () => mockStartPost,
}));

afterEach(() => jest.restoreAllMocks());
beforeEach(() => mockStartPost.mockClear());

const paths = (request: jest.SpyInstance<Promise<unknown>, [ApiRequest]>) =>
  request.mock.calls.map(([call]) => call.path).filter((path) => path.startsWith('/me/posts'));

async function openMyPosts(myPosts: (request: ApiRequest) => unknown) {
  const request = stubApi({ '/users/me': () => ({ user }), '/me/posts': myPosts });
  await renderAuthApp({ signedIn: true, initialUrl: '/my-posts' });
  await screen.findByText('My posts');
  return request;
}

it('lists posts with category, date, budget, item count, status and address on one line each', async () => {
  await openMyPosts(() =>
    postsPage([
      postSummary('a', { category: 'Building Materials', itemCount: 1 }),
      postSummary('b', { status: 'COMPLETED', budgetAmount: 1_250_050 }),
      postSummary('c', { status: 'IN_PROGRESS' }),
    ]),
  );

  const row = await screen.findByTestId('post-row-a');
  expect(row).toBeOnTheScreen();
  expect(screen.getByText('Building Materials')).toHaveProp('numberOfLines', 1);
  expect(screen.getAllByText(formatPostDate('2026-12-28T13:24:00.000Z'))).toHaveLength(3);
  expect(screen.getByText('₦50,000 · 1 item')).toBeOnTheScreen();
  expect(screen.getByText('₦12,500.50 · 4 items')).toBeOnTheScreen();
  expect(screen.getAllByText('National Theatre, Iganmu, Lagos')[0]).toHaveProp('numberOfLines', 1);
  expect(screen.getByTestId('status-OPEN')).toBeOnTheScreen();
  expect(screen.getByTestId('status-COMPLETED')).toHaveTextContent('Completed');
  expect(screen.getByTestId('status-IN_PROGRESS')).toHaveTextContent('In progress');
  expect(screen.getByTestId('post-row-c').props.accessibilityLabel).toMatch(/, in progress, /);
});

it('asks for each filter and shows its own empty message', async () => {
  const request = await openMyPosts(() => postsPage([]));

  expect(await screen.findByText('No posts yet')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Post a list'));
  expect(mockStartPost).toHaveBeenCalledWith({});

  await fireEvent.press(screen.getByTestId('filter-OPEN'));
  expect(await screen.findByText('No open posts')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('filter-IN_PROGRESS'));
  expect(await screen.findByText('Nothing in progress')).toBeOnTheScreen();
  expect(
    screen.getByText('Posts you’ve paid a shopper for show here until you confirm delivery.'),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('filter-COMPLETED'));
  expect(await screen.findByText('No completed posts yet')).toBeOnTheScreen();
  expect(screen.queryByText('Post a list')).toBeNull();
  expect(screen.getByTestId('filter-COMPLETED')).toBeSelected();
  expect(screen.getByTestId('filter-ALL')).not.toBeSelected();

  expect(paths(request)).toEqual([
    '/me/posts?page=1&limit=20',
    '/me/posts?page=1&limit=20&status=OPEN',
    '/me/posts?page=1&limit=20&status=IN_PROGRESS',
    '/me/posts?page=1&limit=20&status=COMPLETED',
  ]);
});

it('lists the tabs in order: All, Open, In progress, Completed', async () => {
  await openMyPosts(() => postsPage([]));
  await screen.findByText('No posts yet');
  expect(screen.getAllByRole('tab').map((tab) => tab.props.testID)).toEqual([
    'filter-ALL',
    'filter-OPEN',
    'filter-IN_PROGRESS',
    'filter-COMPLETED',
  ]);
});

it('loads the next page near the end of the list', async () => {
  const request = await openMyPosts(({ path }) =>
    path.includes('page=2')
      ? postsPage([postSummary('c', { category: 'Electronics' })], { page: 2, total: 3, totalPages: 2 })
      : postsPage([postSummary('a'), postSummary('b')], { total: 3, totalPages: 2 }),
  );
  await screen.findByTestId('post-row-a');

  await act(() => fireEvent(screen.getByTestId('my-posts-list'), 'onEndReached'));

  expect(await screen.findByText('Electronics')).toBeOnTheScreen();
  expect(paths(request)).toEqual(['/me/posts?page=1&limit=20', '/me/posts?page=2&limit=20']);
});

it('offers Retry when the next page fails', async () => {
  let failNext = true;
  await openMyPosts(({ path }) => {
    if (!path.includes('page=2')) return postsPage([postSummary('a')], { total: 2, totalPages: 2 });
    if (failNext) {
      failNext = false;
      throw apiError(500, 'Server error');
    }
    return postsPage([postSummary('b', { category: 'Electronics' })], { page: 2, total: 2, totalPages: 2 });
  });
  await screen.findByTestId('post-row-a');

  await act(() => fireEvent(screen.getByTestId('my-posts-list'), 'onEndReached'));
  expect(await screen.findByText('Couldn’t load more.')).toBeOnTheScreen();

  await fireEvent.press(screen.getByText('Retry'));
  expect(await screen.findByText('Electronics')).toBeOnTheScreen();
  expect(screen.queryByText('Couldn’t load more.')).toBeNull();
});

it('shows an error with Try again when the first page fails', async () => {
  let fail = true;
  await openMyPosts(() => {
    if (fail) {
      fail = false;
      throw apiError(500, 'Server error');
    }
    return postsPage([postSummary('a')]);
  });

  expect(await screen.findByText('We couldn’t load your posts')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByTestId('post-row-a')).toBeOnTheScreen();
});

it('reloads on pull to refresh', async () => {
  const request = await openMyPosts(() => postsPage([postSummary('a')]));
  await screen.findByTestId('post-row-a');

  const list = screen.getByTestId('my-posts-list');
  await act(() => list.props.refreshControl.props.onRefresh());

  await waitFor(() => expect(paths(request)).toHaveLength(2));
});

it('opens a post from its row', async () => {
  stubApi({
    '/users/me': () => ({ user }),
    '/me/posts': () => postsPage([postSummary('p1')]),
    '/me/posts/p1': () => ({ post: fullPost() }),
    '/me/posts/p1/offers': () => offersPage([]),
  });
  await renderAuthApp({ signedIn: true, initialUrl: '/my-posts' });

  await fireEvent.press(await screen.findByTestId('post-row-p1'));

  expect(await screen.findByText('Your post')).toBeOnTheScreen();
});

describe('Post tab line', () => {
  async function openPostTab(total: number) {
    stubApi({
      '/users/me': () => ({ user }),
      '/me/posts': () => postsPage(Array.from({ length: Math.min(total, 20) }, (_, i) => postSummary(`p${i}`)), { total }),
    });
    await renderAuthApp({ signedIn: true });
    await screen.findByText('Post a request. Get your Shoppa.');
  }

  it('says how many posts there are and opens My posts', async () => {
    await openPostTab(6);
    expect(await screen.findByText(/You have 6 posts\./)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('my-posts-link'));
    expect(await screen.findByText('My posts')).toBeOnTheScreen();
  });

  it('says "1 post" for one', async () => {
    await openPostTab(1);
    expect(await screen.findByText(/You have 1 post\./)).toBeOnTheScreen();
  });

  it('is hidden with no posts', async () => {
    await openPostTab(0);
    await waitFor(() => expect(screen.queryByTestId('my-posts-link')).toBeNull());
  });
});
