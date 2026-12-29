import { router } from 'expo-router';
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { formatPostDate } from '@/features/post/format-date';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { fullPost, offersPage, offerSummary } from '../../../../../test/post-fixtures';

afterEach(() => jest.restoreAllMocks());

const noOffers = () => offersPage([]);

async function openPost(answer: () => unknown, offers: (path: string) => unknown = noOffers) {
  const request = stubApi({
    '/users/me': () => ({ user }),
    '/me/posts/p1': answer,
    '/me/posts/p1/offers': (req) => offers((req as { path: string }).path),
  });
  await renderAuthApp({ signedIn: true, initialUrl: '/my-posts/p1' });
  return request;
}

const offerCalls = (request: jest.SpyInstance) =>
  request.mock.calls.filter(([call]) => (call as { path: string }).path.startsWith('/me/posts/p1/offers'));

const three = [
  offerSummary('o1', { shopper: { id: 'u1', name: 'Adamu G.', avatarUrl: null } }),
  offerSummary('o2', { priceAmount: 5_000_000, shopper: { id: 'u2', name: 'Chioma N.', avatarUrl: null } }),
  offerSummary('o3', { priceAmount: 4_500_000, shopper: { id: 'u3', name: 'Tunde B.', avatarUrl: null } }),
];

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

describe('offers', () => {
  it('lists the offers under the post with the count in the heading', async () => {
    await openPost(() => ({ post: fullPost() }), () => offersPage(three));

    expect(await screen.findByText('Offers (3)')).toBeOnTheScreen();
    expect(screen.getByTestId('offer-row-o1')).toBeOnTheScreen();
    expect(screen.getByText('Chioma N.')).toBeOnTheScreen();
    expect(within(screen.getByTestId('offer-row-o2')).getByText('₦50,000')).toBeOnTheScreen();
    expect(within(screen.getByTestId('offer-row-o3')).getByText('₦45,000')).toBeOnTheScreen();
    expect(screen.queryByTestId('offers-empty')).toBeNull();
  });

  it("opens the offer's chat from its message bubble", async () => {
    await openPost(() => ({ post: fullPost() }), () => offersPage(three));
    await fireEvent.press(await screen.findByLabelText('Chat with Tunde B.'));
    expect(screen).toHavePathname('/chats/c-o3');
  });

  it('says so when an offer has no chat to open', async () => {
    const old = offerSummary('o9', { conversationId: null, shopper: { id: 'u9', name: 'Ife K.', avatarUrl: null } });
    await openPost(() => ({ post: fullPost() }), () => offersPage([old]));
    await fireEvent.press(await screen.findByLabelText('Chat with Ife K.'));
    expect(await screen.findByText('This offer has no chat yet.')).toBeOnTheScreen();
  });

  it('loads the next 20 when the list reaches the end', async () => {
    const request = await openPost(
      () => ({ post: fullPost() }),
      (path) =>
        path.includes('page=2')
          ? offersPage([offerSummary('o21', { shopper: { id: 'u21', name: 'Halima Y.', avatarUrl: null } })], {
              page: 2,
              total: 21,
              totalPages: 2,
            })
          : offersPage(three, { total: 21, totalPages: 2 }),
    );
    expect(await screen.findByText('Offers (21)')).toBeOnTheScreen();

    await fireEvent(screen.getByTestId('offers-list'), 'onEndReached');
    expect(await screen.findByText('Halima Y.')).toBeOnTheScreen();
    expect(offerCalls(request).map(([call]) => (call as { path: string }).path)).toEqual([
      '/me/posts/p1/offers?page=1&limit=20',
      '/me/posts/p1/offers?page=2&limit=20',
    ]);
  });

  it('offers Retry when the next page fails', async () => {
    let failNext = true;
    await openPost(
      () => ({ post: fullPost() }),
      (path) => {
        if (path.includes('page=2')) {
          if (failNext) {
            failNext = false;
            throw apiError(500, 'Server error');
          }
          return offersPage([offerSummary('o21', { shopper: { id: 'u21', name: 'Halima Y.', avatarUrl: null } })], {
            page: 2,
            total: 21,
            totalPages: 2,
          });
        }
        return offersPage(three, { total: 21, totalPages: 2 });
      },
    );
    await screen.findByText('Offers (21)');

    await fireEvent(screen.getByTestId('offers-list'), 'onEndReached');
    expect(await screen.findByTestId('offers-load-more-failed')).toBeOnTheScreen();
    await fireEvent.press(within(screen.getByTestId('offers-load-more-failed')).getByText('Retry'));
    expect(await screen.findByText('Halima Y.')).toBeOnTheScreen();
  });

  it('keeps the post on screen and offers Try again when the offers fail to load', async () => {
    let fail = true;
    await openPost(
      () => ({ post: fullPost() }),
      () => {
        if (fail) {
          fail = false;
          throw apiError(500, 'Server error');
        }
        return offersPage(three);
      },
    );

    expect(await screen.findByText('We couldn’t load the offers')).toBeOnTheScreen();
    expect(screen.getByText('Your post')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Try again'));
    expect(await screen.findByText('Offers (3)')).toBeOnTheScreen();
  });

  it('reloads the post and its offers on pull to refresh', async () => {
    let offers = [three[0]];
    const request = await openPost(() => ({ post: fullPost() }), () => offersPage(offers));
    expect(await screen.findByText('Offers (1)')).toBeOnTheScreen();

    offers = three;
    const list = screen.getByTestId('offers-list');
    await act(async () => {
      await list.props.refreshControl.props.onRefresh();
    });
    expect(await screen.findByText('Offers (3)')).toBeOnTheScreen();
    const postCalls = request.mock.calls.filter(([call]) => (call as { path: string }).path === '/me/posts/p1');
    expect(postCalls).toHaveLength(2);
  });

  it('looks for new offers when the screen is shown again', async () => {
    let offers = [three[0]];
    const request = await openPost(() => ({ post: fullPost() }), () => offersPage(offers));
    expect(await screen.findByText('Offers (1)')).toBeOnTheScreen();
    expect(offerCalls(request)).toHaveLength(1);

    offers = three;
    await act(() => router.push('/create-post/category'));
    await act(() => router.back());
    await waitFor(() => expect(offerCalls(request)).toHaveLength(2));
    expect(await screen.findByText('Offers (3)')).toBeOnTheScreen();
  });
});
