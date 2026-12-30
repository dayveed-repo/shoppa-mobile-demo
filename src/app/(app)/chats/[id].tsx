import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import { useMe } from '@/features/auth/use-me';
import type { ChatMessage } from '@/features/chat/chat-api';
import { setOpenChat } from '@/features/chat/chat-cache';
import { chatDayLabel, isSameDay } from '@/features/chat/chat-time';
import { ChatHeader } from '@/features/chat/components/ChatHeader';
import { Composer } from '@/features/chat/components/Composer';
import { DayLabel } from '@/features/chat/components/DayLabel';
import { DeclinedNotice } from '@/features/chat/components/DeclinedNotice';
import { MessageBubble } from '@/features/chat/components/MessageBubble';
import { useConversation } from '@/features/chat/use-conversation';
import { useMarkRead } from '@/features/chat/use-mark-read';
import { useMessages } from '@/features/chat/use-messages';
import { useSendMessage } from '@/features/chat/use-send-message';
import { ConfirmSheet } from '@/features/order/components/ConfirmSheet';
import { OrderBar } from '@/features/order/components/OrderBar';
import { OrderSheet } from '@/features/order/components/OrderSheet';
import { PaySheet } from '@/features/order/components/PaySheet';
import { formatDueDate, planPayments, unpaidPayments } from '@/features/order/payment-plan';
import { useConfirmOrder, usePayNext, usePayOffer } from '@/features/order/use-order-actions';
import { FullDetailsSheet } from '@/features/post/components/FullDetailsSheet';
import { formatMoney, PAYMENT_TYPE_LABEL } from '@/features/post/money';
import { TopUpSheet } from '@/features/wallet/components/TopUpSheet';
import { useWallet } from '@/features/wallet/use-wallet';
import { ApiError } from '@/lib/api-error';
import { useAppActive } from '@/lib/use-app-active';
import { getErrorMessage } from '@/lib/errors';

export const MORE_SOON = 'More options are coming soon';

/** Which sheet is open over the chat. Only one at a time: each is its own modal. */
type Sheet = 'details' | 'pay' | 'order' | 'pay-next' | 'confirm' | 'top-up' | null;

/** "Adamu G." → "Adamu", for "Message to Adamu". */
const firstNameOf = (name: string) => name.split(/\s+/)[0] || name;

/**
 * One chat (Figma "Messages", approved mockup "Chat"): the header with the
 * post and its pills, the messages newest at the bottom (older pages load as
 * you scroll up), and the message box. Opening it, and each message that
 * arrives while it's on screen, marks the other person's messages read.
 */
export default function Chat() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const me = useMe().data?.id;
  const conversation = useConversation(id);
  const messages = useMessages(id);
  const { send, retry } = useSendMessage(id, me);
  const [sheet, setSheet] = useState<Sheet>(null);
  // A top-up opened from a payment sheet goes back to that sheet afterwards.
  const [topUp, setTopUp] = useState<{ amount: number; back: Sheet } | null>(null);
  const isBuyer = conversation.data?.role === 'BUYER';
  const wallet = useWallet({ enabled: isBuyer });
  const order = conversation.data?.order ?? null;
  const payOffer = usePayOffer(id);
  const payNext = usePayNext(order?.id ?? '');
  const confirmOrder = useConfirmOrder(order?.id ?? '');
  const [focused, setFocused] = useState(false);
  const appActive = useAppActive();
  const toast = useToast();

  // While on screen, new messages here don't count as unread.
  useFocusEffect(
    useCallback(() => {
      setOpenChat(id);
      setFocused(true);
      return () => {
        setOpenChat(null);
        setFocused(false);
      };
    }, [id]),
  );

  useMarkRead({
    conversationId: id,
    me,
    newestUnreadId: messages.messages.find((m) => !m.mine && !m.readAt)?.id,
    active: focused && appActive,
  });

  const loadOlder = () => {
    if (messages.hasNextPage && !messages.isFetchingNextPage && !messages.isFetchNextPageError) {
      void messages.fetchNextPage();
    }
  };

  if (!conversation.data) {
    let body;
    if (conversation.isError && conversation.error instanceof ApiError && conversation.error.status === 404) {
      body = (
        <EmptyState
          icon="message"
          title="Chat not found"
          message="It may have been removed, or it isn't one of yours."
          action={{ label: 'Back', onPress: () => router.back() }}
          testID="chat-not-found"
        />
      );
    } else if (conversation.isError) {
      body = <ErrorState message={getErrorMessage(conversation.error)} onRetry={() => conversation.refetch()} />;
    } else {
      body = <BrandLoader message="Loading messages…" />;
    }
    return (
      <View className="flex-1 bg-white">
        <SafeAreaView edges={['top']} className="px-5 pt-2">
          <IconButton icon="chevron-left" accessibilityLabel="Back" onPress={() => router.back()} testID="back" />
        </SafeAreaView>
        <View className="flex-1">{body}</View>
      </View>
    );
  }

  const chat = conversation.data;
  const rows = messages.messages;
  const shopper = firstNameOf(chat.other.name);

  // Closing a payment sheet starts its next request afresh (a new clientId).
  const close = () => {
    setSheet(null);
    payOffer.reset();
    payNext.reset();
    confirmOrder.reset();
  };
  const openTopUp = (amount: number, back: Sheet) => {
    setTopUp({ amount, back });
    setSheet('top-up');
  };
  const paid = (total: number) => {
    setSheet(null);
    toast.show(`Paid ${formatMoney(total)} to Shoppa`, 'info', 'money-hand');
  };

  let list;
  if (messages.isPending) {
    list = <BrandLoader message="Loading messages…" slowMessage="Still loading messages…" />;
  } else if (messages.isError && !messages.data) {
    list = (
      <ErrorState
        title="We couldn’t load the messages"
        message={getErrorMessage(messages.error)}
        onRetry={() => messages.refetch()}
      />
    );
  } else {
    list = (
      <FlatList<ChatMessage>
        // Inverted: the newest message sits at the bottom, older pages load at the top.
        inverted
        data={rows}
        keyExtractor={(message) => message.id}
        renderItem={({ item, index }) => {
          const older = rows[index + 1];
          // The day starts here when the next older message is another day (or there's no older one).
          const firstOfDay = older ? !isSameDay(older.createdAt, item.createdAt) : !messages.hasNextPage;
          return (
            <View>
              {firstOfDay ? <DayLabel label={chatDayLabel(item.createdAt)} /> : null}
              <MessageBubble message={item} onRetry={() => retry(item)} />
            </View>
          );
        }}
        onEndReached={loadOlder}
        onEndReachedThreshold={0.3}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="py-4"
        ListFooterComponent={
          messages.isFetchingNextPage ? (
            <View className="items-center py-4" testID="loading-older">
              <InlineLoader color="primary" />
            </View>
          ) : messages.isFetchNextPageError ? (
            <View className="flex-row items-center justify-center gap-3 py-4" testID="load-older-failed">
              <Text variant="body-sm" className="text-grey-300">
                Couldn’t load older messages.
              </Text>
              <Pill label="Retry" variant="outline" onPress={() => messages.fetchNextPage()} />
            </View>
          ) : undefined
        }
        testID="messages-list"
      />
    );
  }

  return (
    <View className="flex-1 bg-grey-25" testID="chat">
      <ChatHeader
        conversation={chat}
        onViewDetails={() => setSheet('details')}
        onMakePayment={() => setSheet('pay')}
        onMore={() => toast.show(MORE_SOON, 'info', 'dots')}
      />
      {order ? <OrderBar order={order} onViewDetails={() => setSheet('order')} /> : null}
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View className="flex-1">{list}</View>
        {chat.offer.status === 'DECLINED' ? (
          <DeclinedNotice role={chat.role} />
        ) : (
          <Composer recipient={shopper} onSend={send} onError={(message) => toast.show(message)} />
        )}
      </KeyboardAvoidingView>
      <FullDetailsSheet post={chat.post} visible={sheet === 'details'} onClose={() => setSheet(null)} />

      {isBuyer && !order ? (
        <PaySheet
          visible={sheet === 'pay'}
          title={`Pay ${chat.other.name}`}
          subtitle={`${chat.post.category} · ${PAYMENT_TYPE_LABEL[chat.post.paymentType]}`}
          priceAmount={chat.offer.priceAmount}
          currency={chat.offer.currency}
          payments={planPayments(chat.offer.priceAmount, chat.post.paymentType)}
          whenOf={(payment, index) => (index === 0 ? 'Today, when you pay' : `Due ${formatDueDate(payment.dueOn)}`)}
          wallet={wallet.data}
          pay={(count) => payOffer.mutateAsync(count)}
          onClose={close}
          onTopUp={(amount) => openTopUp(amount, 'pay')}
          onPaid={paid}
        />
      ) : null}

      {order ? (
        <>
          <OrderSheet
            visible={sheet === 'order'}
            order={order}
            role={chat.role}
            category={chat.post.category}
            otherName={chat.other.name}
            onClose={() => setSheet(null)}
            onMakePayment={() => setSheet('pay-next')}
            onConfirm={() => setSheet('confirm')}
          />
          {isBuyer ? (
            <>
              <PaySheet
                visible={sheet === 'pay-next'}
                title="Make a payment"
                subtitle={`${chat.post.category} · ${chat.other.name}`}
                priceAmount={order.priceAmount}
                currency={order.currency}
                payments={unpaidPayments(order)}
                whenOf={(payment) => `Due ${formatDueDate(payment.dueOn)}`}
                wallet={wallet.data}
                pay={(count) => payNext.mutateAsync(count)}
                onClose={close}
                onTopUp={(amount) => openTopUp(amount, 'pay-next')}
                onPaid={paid}
              />
              <ConfirmSheet
                visible={sheet === 'confirm'}
                order={order}
                shopper={shopper}
                wallet={wallet.data}
                confirm={() => confirmOrder.mutateAsync()}
                onClose={close}
                onTopUp={(amount) => openTopUp(amount, 'confirm')}
                onConfirmed={() => {
                  setSheet(null);
                  toast.show(`Delivery confirmed. ${shopper} has been paid.`, 'info', 'check-circle');
                }}
              />
            </>
          ) : null}
        </>
      ) : null}

      {isBuyer ? (
        <TopUpSheet
          visible={sheet === 'top-up'}
          wallet={wallet.data}
          initialAmount={topUp?.amount ?? null}
          onClose={() => setSheet(topUp?.back ?? null)}
          onDone={(amount) => {
            toast.show(`Added ${formatMoney(amount * 100)} to your wallet`, 'info');
            setSheet(topUp?.back ?? null);
          }}
        />
      ) : null}
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}
