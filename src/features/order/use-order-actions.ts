import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useRequestId } from '@/lib/use-request-id';

import { confirmOrder, payNext, payOffer, type OrderResult } from './order-api';
import { applyOrderResult } from './order-cache';

/**
 * One money action with its `clientId`: made on the first press, reused when
 * the same request is tried again after a failure (or retried by TanStack
 * Query after a dropped connection), so the API counts it once. `reset`
 * starts over, e.g. when the sheet closes.
 */
function useMoneyAction<Vars>(send: (vars: Vars, clientId: string) => Promise<OrderResult>) {
  const queryClient = useQueryClient();
  const requestId = useRequestId();
  const mutation = useMutation({
    mutationFn: (vars: Vars) => send(vars, requestId.idFor(vars)),
    onSuccess: (result) => {
      requestId.reset();
      applyOrderResult(queryClient, result);
    },
  });
  return { ...mutation, reset: () => (requestId.reset(), mutation.reset()) };
}

/** Pays the shopper's offer: the order and its first `count` payments. */
export function usePayOffer(conversationId: string) {
  return useMoneyAction((count: number, clientId) => payOffer(conversationId, { clientId, count }));
}

/** Pays the order's next `count` payments. */
export function usePayNext(orderId: string) {
  return useMoneyAction((count: number, clientId) => payNext(orderId, { clientId, count }));
}

/** Pays what's left and releases the full price to the shopper. */
export function useConfirmOrder(orderId: string) {
  return useMoneyAction((_: void, clientId) => confirmOrder(orderId, { clientId }));
}
