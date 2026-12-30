import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';

import { confirmOrder, fetchOrder, orderKeys, payNext, payOffer, shortfallOf } from './order-api';

afterEach(() => jest.restoreAllMocks());

it('pays an offer, pays next, confirms and reads an order', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue({ order: { id: 'ord1' } });
  await payOffer('c 1', { clientId: 'k1', count: 2 });
  await payNext('ord1', { clientId: 'k2', count: 1 });
  await confirmOrder('ord1', { clientId: 'k3' });
  await expect(fetchOrder('ord1')).resolves.toEqual({ id: 'ord1' });
  expect(request.mock.calls.map(([call]) => call)).toEqual([
    { method: 'POST', path: '/me/conversations/c%201/order', body: { clientId: 'k1', count: 2 } },
    { method: 'POST', path: '/me/orders/ord1/payments', body: { clientId: 'k2', count: 1 } },
    { method: 'POST', path: '/me/orders/ord1/confirm', body: { clientId: 'k3' } },
    { path: '/me/orders/ord1' },
  ]);
  expect(orderKeys.detail('ord1')).toEqual(['order', 'ord1']);
});

it('reads the shortfall from "Not enough in your wallet." only', () => {
  const short = new ApiError(409, {
    statusCode: 409,
    message: 'Not enough in your wallet.',
    shortfallAmount: 1_166_666,
  });
  expect(shortfallOf(short)).toBe(1_166_666);
  expect(shortfallOf(new ApiError(409, { message: 'This post already has an order.' }))).toBeNull();
  expect(shortfallOf(new ApiError(400, { shortfallAmount: 5 }))).toBeNull();
  expect(shortfallOf(new Error('offline'))).toBeNull();
});
