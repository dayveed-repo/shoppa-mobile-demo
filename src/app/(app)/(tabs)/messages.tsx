import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Pill } from '@/components/ui/Pill';
import { TabHeader } from '@/components/ui/TabHeader';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import type { ConversationSummary } from '@/features/chat/chat-api';
import { ConversationRow } from '@/features/chat/components/ConversationRow';
import { useConversations } from '@/features/chat/use-conversations';
import { getErrorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

/**
 * Messages tab (approved mockup "Messages list"): the user's chats, latest
 * message first, 20 at a time as they scroll. The socket keeps it live: a new
 * message moves its chat to the top and marks it unread.
 */
export default function MessagesTab() {
  const query = useConversations();
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await query.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [query]);

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetchingNextPage && !query.isFetchNextPageError) void query.fetchNextPage();
  };

  // Until the chat screen is built (step 3), a row says so, like the offer bubble did.
  const open = () => toast.show('Chat is coming soon', 'info', 'message');

  let body;
  if (query.isPending) {
    body = <BrandLoader message="Loading your messages…" slowMessage="Still loading your messages…" />;
  } else if (query.isError && !query.data) {
    body = (
      <ErrorState
        title="We couldn’t load your messages"
        message={getErrorMessage(query.error)}
        onRetry={() => query.refetch()}
      />
    );
  } else {
    body = (
      <FlatList<ConversationSummary>
        data={query.conversations}
        keyExtractor={(chat) => chat.id}
        renderItem={({ item }) => <ConversationRow conversation={item} onPress={open} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        contentContainerClassName="grow pb-8 pt-2"
        ListEmptyComponent={
          <EmptyState
            icon="message"
            title="No messages yet"
            message="When a shopper makes an offer on your list, you'll chat here."
          />
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <View className="items-center py-5" testID="loading-more">
              <InlineLoader color="primary" />
            </View>
          ) : query.isFetchNextPageError ? (
            <View className="flex-row items-center justify-center gap-3 py-5" testID="load-more-failed">
              <Text variant="body-sm" className="text-grey-300">
                Couldn’t load more.
              </Text>
              <Pill label="Retry" variant="outline" onPress={() => query.fetchNextPage()} />
            </View>
          ) : undefined
        }
        testID="chats-list"
      />
    );
  }

  return (
    <View className="flex-1 bg-white">
      <TabHeader title="Messages" />
      <View className="flex-1">{body}</View>
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}
