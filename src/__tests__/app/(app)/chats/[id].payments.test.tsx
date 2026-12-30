import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import * as socketIo from 'socket.io-client';

import type { ConversationDetail } from '@/features/chat/chat-api';
import type { ApiRequest } from '@/lib/api';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { conversationDetail, conversationsPage, messagesPage } from '../../../../../test/chat-fixtures';
import { completedOrder, order, wallet } from '../../../../../test/order-fixtures';
import { fullPost } from '../../../../../test/post-fixtures';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));

type FakeSocket = { __emit: (event: string, ...args: unknown[]) => void };
const sockets = socketIo as unknown as { __sockets: FakeSocket[]; __reset: () => void };

beforeEach(() => sockets.__reset());
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

/** Adamu's ₦50,000 offer on a post paid in 3, as the buyer sees it. */
function chat(changes: Partial<ConversationDetail> = {}): ConversationDetail {
  return conversationDetail({
    offer: { id: 'o1', priceAmount: 5_000_000, currency: 'NGN', status: 'PENDING' },
    post: fullPost({ paymentType: 'THREE_INSTALMENTS' }),
    ...changes,
  });
}

type Handlers = Record<string, (request: ApiRequest) => unknown>;

async function openChat(detail: ConversationDetail, handlers: Handlers = {}) {
  let current = detail;
  const request = stubApi({
    '/users/me': () => ({ user }),
    '/me/conversations': () => conversationsPage([]),
    '/me/conversations/unread': () => ({ conversations: 0 }),
    '/me/conversations/c1': () => ({ conversation: current }),
    '/me/conversations/c1/messages': () => messagesPage([]),
    '/me/conversations/c1/read': () => ({ read: 0, readAt: null }),
    '/me/wallet': () => ({ wallet: wallet() }),
    '/me/posts': () => ({ posts: [], page: 1, limit: 20, total: 0, totalPages: 0 }),
    ...handlers,
  });
  await renderAuthApp({ signedIn: true, initialUrl: '/chats/c1' });
  await screen.findByTestId('chat');
  return { request, setChat: (next: ConversationDetail) => (current = next) };
}

const sent = (request: jest.SpyInstance<Promise<unknown>, [ApiRequest]>, path: string) =>
  request.mock.calls.map(([call]) => call).filter((call) => call.path === path);

const checked = (position: number) => screen.getByTestId(`pick-${position}`).props.accessibilityState.checked;

describe('paying the offer', () => {
  it('lists the payments with the 1st always ticked, and only allows them in order', async () => {
    await openChat(chat());
    await fireEvent.press(screen.getByTestId('chat-make-payment'));
    const sheet = within(await screen.findByTestId('pay-sheet'));

    expect(sheet.getByText('Pay Adamu G.')).toBeOnTheScreen();
    expect(sheet.getByText('Grocery (food stuffs) · 3 Instalments')).toBeOnTheScreen();
    expect(sheet.getByTestId('payment-1-when')).toHaveTextContent('Today, when you pay');
    expect(sheet.getByText('₦16,666.68')).toBeOnTheScreen(); // the leftover kobo on the last
    expect([checked(1), checked(2), checked(3)]).toEqual([true, false, false]);
    expect(sheet.getByTestId('pay-submit')).toHaveTextContent('Pay ₦16,666.66 now');

    await fireEvent.press(sheet.getByTestId('pick-1')); // locked
    await fireEvent.press(sheet.getByTestId('pick-3')); // can't skip the 2nd
    expect([checked(1), checked(2), checked(3)]).toEqual([true, false, false]);

    await fireEvent.press(sheet.getByTestId('pick-2'));
    expect(sheet.getByTestId('pay-submit')).toHaveTextContent('Pay ₦33,333.32 (2 payments) now');
    await fireEvent.press(sheet.getByTestId('pick-3'));
    expect(sheet.getByTestId('pay-submit')).toHaveTextContent('Pay ₦50,000 (all 3) now');
    await fireEvent.press(sheet.getByTestId('pick-2')); // only the last ticked comes off
    expect(checked(3)).toBe(true);
    await fireEvent.press(sheet.getByTestId('pick-3'));
    expect([checked(1), checked(2), checked(3)]).toEqual([true, true, false]);
  });

  it('pays, then shows the order line and In progress, and hides Make Payment', async () => {
    const paidOrder = order({
      heldAmount: 3_333_332,
      paidAmount: 3_333_332,
      leftAmount: 1_666_668,
      payments: order().payments.map((p) => (p.position < 3 ? { ...p, paidAt: '2026-12-29T10:00:00.000Z' } : p)),
    });
    const { request, setChat } = await openChat(chat(), {
      '/me/conversations/c1/order': () => {
        setChat(chat({ order: paidOrder, offer: { ...chat().offer, status: 'IN_PROGRESS' } }));
        return { order: paidOrder, wallet: wallet({ balanceAmount: 2_712_668 }) };
      },
    });
    await fireEvent.press(screen.getByTestId('chat-make-payment'));
    await fireEvent.press(await screen.findByTestId('pick-2'));
    await fireEvent.press(screen.getByTestId('pay-submit'));

    expect(await screen.findByText('Paid ₦33,333.32 to Shoppa')).toBeOnTheScreen();
    expect(sent(request, '/me/conversations/c1/order')[0].body).toEqual({ clientId: expect.any(String), count: 2 });
    expect(screen.getByTestId('order-line')).toHaveTextContent('Order · 2 of 3 paid · next due 12 Jan');
    expect(screen.getByTestId('offer-status-IN_PROGRESS')).toBeOnTheScreen();
    expect(screen.queryByTestId('chat-make-payment')).toBeNull();
  });

  it('shows what the wallet is short by and tops up that much, then goes back to paying', async () => {
    let balance = 500_000; // ₦5,000
    const { request } = await openChat(chat(), {
      '/me/wallet': () => ({ wallet: wallet({ balanceAmount: balance }) }),
      '/me/wallet/top-ups': (req) => {
        balance += (req.body as { amount: number }).amount * 100;
        return { transaction: {}, wallet: wallet({ balanceAmount: balance }) };
      },
    });
    await fireEvent.press(screen.getByTestId('chat-make-payment'));
    const sheet = within(await screen.findByTestId('pay-sheet'));
    expect(await sheet.findByTestId('wallet-line-short')).toHaveTextContent('₦11,666.66 short');
    expect(sheet.queryByTestId('pay-submit')).toBeNull();

    await fireEvent.press(sheet.getByTestId('pay-top-up'));
    const topUp = within(await screen.findByTestId('top-up-sheet'));
    expect(topUp.getByTestId('top-up-amount').props.value).toBe('11,667');
    await fireEvent.press(topUp.getByTestId('top-up-submit'));

    expect(await screen.findByText('Added ₦11,667 to your wallet')).toBeOnTheScreen();
    expect(sent(request, '/me/wallet/top-ups')[0].body).toEqual({ clientId: expect.any(String), amount: 11_667 });
    const back = within(await screen.findByTestId('pay-sheet'));
    expect(await back.findByTestId('pay-submit')).toHaveTextContent('Pay ₦16,666.66 now');
  });

  it('shows the API’s refusal, checks the balance again, and retries as the same payment', async () => {
    let calls = 0;
    const { request } = await openChat(chat(), {
      '/me/conversations/c1/order': () => {
        calls += 1;
        if (calls === 1) throw apiError(409, 'This post already has an order.');
        return { order: order(), wallet: wallet() };
      },
    });
    await fireEvent.press(screen.getByTestId('chat-make-payment'));
    await fireEvent.press(await screen.findByTestId('pay-submit'));
    expect(await screen.findByText('This post already has an order.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('pay-submit'));
    expect(await screen.findByText('Paid ₦16,666.66 to Shoppa')).toBeOnTheScreen();
    const [first, second] = sent(request, '/me/conversations/c1/order').map((c) => c.body as { clientId: string });
    expect(second.clientId).toBe(first.clientId);
  });
});

describe('the order', () => {
  it('shows the schedule, what Shoppa holds, and pays the next one in order', async () => {
    const { request } = await openChat(chat({ order: order(), offer: { ...chat().offer, status: 'IN_PROGRESS' } }), {
      '/me/orders/ord1/payments': () => ({ order: order(), wallet: wallet() }),
    });
    expect(screen.getByTestId('order-line')).toHaveTextContent('Order · 1 of 3 paid · next due 5 Jan');
    await fireEvent.press(screen.getByTestId('order-bar'));
    const sheet = within(await screen.findByTestId('order-sheet'));
    expect(sheet.getByTestId('order-tag')).toHaveTextContent('1 of 3 paid');
    expect(sheet.getByTestId('order-held')).toHaveTextContent('₦16,666.66');
    expect(sheet.getByTestId('payment-1-when').props.children).toMatch(/held by Shoppa$/);
    expect(sheet.getByTestId('payment-2-when')).toHaveTextContent('Due 5 Jan 2027');
    expect(sheet.getByTestId('order-note')).toHaveTextContent(
      'Pay the rest before you confirm delivery. Adamu gets the full ₦50,000 when you do.',
    );

    await fireEvent.press(sheet.getByTestId('order-pay'));
    const pay = within(await screen.findByTestId('pay-sheet'));
    expect(pay.getByText('Make a payment')).toBeOnTheScreen();
    expect(pay.queryByTestId('pick-1')).toBeNull();
    expect(checked(2)).toBe(true);
    await fireEvent.press(pay.getByTestId('pay-submit'));
    await waitFor(() =>
      expect(sent(request, '/me/orders/ord1/payments')[0].body).toEqual({ clientId: expect.any(String), count: 1 }),
    );
  });

  it('pays the rest and confirms, then the order is complete', async () => {
    const { request, setChat } = await openChat(
      chat({ order: order(), offer: { ...chat().offer, status: 'IN_PROGRESS' } }),
      {
        '/me/orders/ord1/confirm': () => {
          setChat(chat({ order: completedOrder(), offer: { ...chat().offer, status: 'COMPLETED' } }));
          return { order: completedOrder(), wallet: wallet({ balanceAmount: 2_712_666 }) };
        },
      },
    );
    await fireEvent.press(screen.getByTestId('order-bar'));
    await fireEvent.press(await screen.findByTestId('order-confirm'));
    const sheet = within(await screen.findByTestId('confirm-sheet'));
    expect(sheet.getByTestId('confirm-message')).toHaveTextContent(
      'Pay what’s left to confirm. Shoppa then pays Adamu the full ₦50,000. You can’t undo this.',
    );
    expect(sheet.getByTestId('payment-2-when')).toHaveTextContent('Due 5 Jan 2027, paid now');
    expect(sheet.getByTestId('confirm-submit')).toHaveTextContent('Pay ₦33,333.34 and confirm');

    await fireEvent.press(sheet.getByTestId('confirm-submit'));
    expect(await screen.findByText('Delivery confirmed. Adamu has been paid.')).toBeOnTheScreen();
    expect(sent(request, '/me/orders/ord1/confirm')[0].body).toEqual({ clientId: expect.any(String) });
    expect(screen.getByTestId('order-line')).toHaveTextContent('Order · Completed');
    expect(screen.getByTestId('offer-status-COMPLETED')).toBeOnTheScreen();
  });

  it('offers a top-up instead of confirming when the wallet can’t cover the rest', async () => {
    await openChat(chat({ order: order() }), {
      '/me/wallet': () => ({ wallet: wallet({ balanceAmount: 1_000_000 }) }),
    });
    await fireEvent.press(screen.getByTestId('order-bar'));
    await fireEvent.press(await screen.findByTestId('order-confirm'));
    const sheet = within(await screen.findByTestId('confirm-sheet'));
    expect(await sheet.findByTestId('wallet-line-short')).toHaveTextContent('₦23,333.34 short');
    expect(sheet.getByTestId('confirm-top-up')).toHaveTextContent('Top up ₦23,334');
    expect(sheet.queryByTestId('confirm-submit')).toBeNull();
  });

  it('updates live when the order changes on the other phone', async () => {
    const { setChat } = await openChat(chat({ order: order() }));
    await waitFor(() => expect(sockets.__sockets.length).toBeGreaterThan(0));
    // The chat is fetched again after the event; the API has the new order by then.
    setChat(chat({ order: completedOrder(), offer: { ...chat().offer, status: 'COMPLETED' } }));
    await act(async () =>
      sockets.__sockets.forEach((s) => s.__emit('order:updated', { conversationId: 'c1', order: completedOrder() })),
    );
    await waitFor(() => expect(screen.getByTestId('order-line')).toHaveTextContent('Order · Completed'));
  });
});

describe('the shopper', () => {
  it('sees the order read-only, never Make Payment, and never loads a wallet', async () => {
    const { request } = await openChat(
      chat({ role: 'SHOPPER', other: { id: 'u9', name: 'Ada O.', avatarUrl: null }, order: order() }),
    );
    expect(screen.queryByTestId('chat-make-payment')).toBeNull();
    await fireEvent.press(screen.getByTestId('order-bar'));
    const sheet = within(await screen.findByTestId('order-sheet'));
    expect(sheet.getByText('The order')).toBeOnTheScreen();
    expect(sheet.getByTestId('order-note')).toHaveTextContent(
      'You’ll be paid the full ₦50,000 when the buyer confirms delivery.',
    );
    expect(sheet.queryByTestId('order-pay')).toBeNull();
    expect(sheet.queryByTestId('order-confirm')).toBeNull();
    expect(sent(request, '/me/wallet')).toHaveLength(0);
  });
});

describe('a declined offer', () => {
  it.each(['BUYER', 'SHOPPER'] as const)('closes the chat for the %s: read only, no payment', async (role) => {
    await openChat(chat({ role, offer: { ...chat().offer, status: 'DECLINED' } }));
    expect(screen.getByTestId('offer-status-DECLINED')).toHaveTextContent('Declined');
    expect(screen.getByTestId('declined-notice')).toHaveTextContent(/This offer was declined/);
    expect(screen.queryByTestId('message-input')).toBeNull();
    expect(screen.queryByTestId('chat-make-payment')).toBeNull();
  });
});
