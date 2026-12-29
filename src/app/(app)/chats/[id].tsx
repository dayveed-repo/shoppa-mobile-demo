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
import { MessageBubble } from '@/features/chat/components/MessageBubble';
import { useConversation } from '@/features/chat/use-conversation';
import { useMarkRead } from '@/features/chat/use-mark-read';
import { useMessages } from '@/features/chat/use-messages';
import { useSendMessage } from '@/features/chat/use-send-message';
import { FullDetailsSheet } from '@/features/post/components/FullDetailsSheet';
import { ApiError } from '@/lib/api-error';
import { useAppActive } from '@/lib/use-app-active';
import { getErrorMessage } from '@/lib/errors';

export const PAYMENTS_SOON = 'Payments are coming soon';
export const MORE_SOON = 'More options are coming soon';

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
  const [detailsOpen, setDetailsOpen] = useState(false);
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
        onViewDetails={() => setDetailsOpen(true)}
        onMakePayment={() => toast.show(PAYMENTS_SOON, 'info', 'money-hand')}
        onMore={() => toast.show(MORE_SOON, 'info', 'dots')}
      />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View className="flex-1">{list}</View>
        <Composer recipient={firstNameOf(chat.other.name)} onSend={send} onError={(message) => toast.show(message)} />
      </KeyboardAvoidingView>
      <FullDetailsSheet post={chat.post} visible={detailsOpen} onClose={() => setDetailsOpen(false)} />
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}
