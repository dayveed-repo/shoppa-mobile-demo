import { useQueryClient } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { OrderUpdatedEvent } from '@/features/order/order-api';
import { applyOrderEvent } from '@/features/order/order-cache';
import { api } from '@/lib/api';
import { apiBaseUrl } from '@/lib/config';
import { loadTokens } from '@/lib/session';
import { createChatConnection } from '@/lib/socket';

import { chatKeys, type MessagesReadEvent, type NewMessageEvent } from './chat-api';
import { applyNewMessage, applyRead } from './chat-cache';

/**
 * Keeps one socket open (chat and order updates) while the user is signed in and the app is in
 * front; it sits in the (app) layout, so signing out closes it. Events go
 * straight into the query cache; after a reconnect every chat query is
 * refetched, so anything sent while offline or in the background shows up.
 */
export function SocketProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const connection = createChatConnection({
      url: apiBaseUrl(),
      getToken: async () => (await loadTokens())?.accessToken ?? null,
      renewSession: () => api.renewSession(),
      handlers: {
        'message:new': (event: NewMessageEvent) => applyNewMessage(queryClient, event),
        'messages:read': (event: MessagesReadEvent) => applyRead(queryClient, event),
        'order:updated': (event: OrderUpdatedEvent) => applyOrderEvent(queryClient, event),
      },
      onReconnect: () => void queryClient.invalidateQueries({ queryKey: chatKeys.all }),
    });

    // "inactive" is iOS's brief state for Control Center or a call banner: stay connected.
    const follow = (state: string | null | undefined) =>
      state === 'background' ? connection.stop() : connection.start();
    follow(AppState.currentState);
    const subscription = AppState.addEventListener('change', follow);
    return () => {
      subscription.remove();
      connection.close();
    };
  }, [queryClient]);

  return children;
}
