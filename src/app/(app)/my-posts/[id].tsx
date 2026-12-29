import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import { FullDetailsSheet } from '@/features/post/components/FullDetailsSheet';
import { OfferRow } from '@/features/post/components/OfferRow';
import { PostSummaryCard } from '@/features/post/components/PostSummaryCard';
import type { OfferSummary } from '@/features/post/post-api';
import { useMyPost } from '@/features/post/use-my-post';
import { usePostOffers } from '@/features/post/use-post-offers';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

/** An offer made before chats existed has none to open. */
export const CHAT_MISSING = 'This offer has no chat yet.';

/**
 * A buyer's post (mockup C2): summary on top, then its offers, newest first,
 * 20 at a time as they scroll (approved mockup "Offers on a post"). Pull down
 * to reload both. Full details open in a sheet (C3).
 */
export default function MyPost() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useMyPost(id);
  const offers = usePostOffers(id);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();

  // Back on this screen (from the details sheet's parent stack, another tab or
  // a pushed screen): look for new offers. The app coming to the front is
  // handled for every query by the focus manager (src/lib/query-client.ts).
  const firstFocus = useRef(true);
  const refetchOffers = offers.refetch;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refetchOffers();
    }, [refetchOffers]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([query.refetch(), offers.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [query, offers]);

  const loadMore = () => {
    if (offers.hasNextPage && !offers.isFetchingNextPage && !offers.isFetchNextPageError) void offers.fetchNextPage();
  };

  if (!query.data) {
    let body;
    if (query.isError && query.error instanceof ApiError && query.error.status === 404) {
      body = (
        <EmptyState
          icon="bag"
          title="Post not found"
          message="It may have been removed."
          action={{ label: 'Back', onPress: () => router.back() }}
          testID="post-not-found"
        />
      );
    } else if (query.isError) {
      body = <ErrorState message={getErrorMessage(query.error)} onRetry={() => query.refetch()} />;
    } else {
      body = <BrandLoader message="Loading your post…" />;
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

  const post = query.data;
  return (
    <View className="flex-1 bg-grey-25" testID="post-details">
      <FlatList<OfferSummary>
        data={offers.offers}
        keyExtractor={(offer) => offer.id}
        renderItem={({ item, index }) => (
          <OfferRow
            offer={item}
            first={index === 0}
            last={index === offers.offers.length - 1}
            onMessage={() =>
              item.conversationId
                ? router.push(`/chats/${item.conversationId}`)
                : toast.show(CHAT_MISSING, 'info', 'message')
            }
          />
        )}
        ListHeaderComponent={
          <>
            <PostSummaryCard post={post} onViewDetails={() => setDetailsOpen(true)} />
            <View className="px-5 pb-3 pt-6">
              <Text variant="title" accessibilityRole="header" testID="offers-heading">
                {offers.total > 0 ? `Offers (${offers.total})` : 'Offers'}
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={<OffersPlaceholder query={offers} />}
        ListFooterComponent={<OffersFooter query={offers} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        contentContainerClassName="grow pb-10"
        testID="offers-list"
      />
      <FullDetailsSheet post={post} visible={detailsOpen} onClose={() => setDetailsOpen(false)} />
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}

type OffersQuery = ReturnType<typeof usePostOffers>;

/** In place of rows: loading, a failed first load, or none yet. */
function OffersPlaceholder({ query }: { query: OffersQuery }) {
  let body;
  if (query.isPending) {
    body = (
      <View className="py-8">
        <BrandLoader message="Loading offers…" testID="offers-loading" />
      </View>
    );
  } else if (query.isError) {
    body = (
      <ErrorState
        title="We couldn’t load the offers"
        message={getErrorMessage(query.error)}
        onRetry={() => query.refetch()}
      />
    );
  } else {
    body = (
      <EmptyState
        icon="message"
        title="No offers yet"
        message="Shoppers can see your list. Their offers will show up here."
        testID="offers-empty"
      />
    );
  }
  return <View className="mx-5 rounded-2xl bg-white">{body}</View>;
}

/** Under the rows: the next page loading, or a retry when it failed. */
function OffersFooter({ query }: { query: OffersQuery }) {
  if (query.isFetchingNextPage) {
    return (
      <View className="items-center py-5" testID="offers-loading-more">
        <InlineLoader color="primary" />
      </View>
    );
  }
  if (query.isFetchNextPageError) {
    return (
      <View className="flex-row items-center justify-center gap-3 py-5" testID="offers-load-more-failed">
        <Text variant="body-sm" className="text-grey-300">
          Couldn’t load more.
        </Text>
        <Pill label="Retry" variant="outline" onPress={() => query.fetchNextPage()} />
      </View>
    );
  }
  return null;
}
