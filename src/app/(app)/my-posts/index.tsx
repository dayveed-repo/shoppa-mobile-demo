import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { EmptyState, type EmptyStateProps } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { FilterTabs } from '@/features/post/components/FilterTabs';
import { PostRow } from '@/features/post/components/PostRow';
import type { PostFilter, PostSummary } from '@/features/post/post-api';
import { useStartPost } from '@/features/post/start-post';
import { useMyPosts } from '@/features/post/use-my-posts';
import { getErrorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

const EMPTY: Record<PostFilter, Omit<EmptyStateProps, 'action'>> = {
  ALL: { icon: 'bag', title: 'No posts yet', message: 'Post a shopping list and shoppers will send you offers.' },
  OPEN: { icon: 'bag', title: 'No open posts', message: 'Posts waiting for offers show here.' },
  IN_PROGRESS: {
    icon: 'money-hand',
    title: 'Nothing in progress',
    message: 'Posts you’ve paid a shopper for show here until you confirm delivery.',
  },
  COMPLETED: { icon: 'check-circle', title: 'No completed posts yet', message: 'Posts you’ve finished show here.' },
};

/** My posts (mockup A2): the buyer's posts, filtered, 20 at a time as they scroll. */
export default function MyPosts() {
  const [filter, setFilter] = useState<PostFilter>('ALL');
  const startPost = useStartPost();
  const query = useMyPosts(filter);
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

  let body;
  if (query.isPending) {
    body = <BrandLoader message="Loading your posts…" slowMessage="Still loading your posts…" />;
  } else if (query.isError && !query.data) {
    body = (
      <ErrorState
        title="We couldn’t load your posts"
        message={getErrorMessage(query.error)}
        onRetry={() => query.refetch()}
      />
    );
  } else {
    body = (
      <FlatList<PostSummary>
        data={query.posts}
        keyExtractor={(post) => post.id}
        renderItem={({ item }) => <PostRow post={item} onPress={() => router.push(`/my-posts/${item.id}`)} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        contentContainerClassName="grow pb-8"
        ListEmptyComponent={
          <EmptyState
            {...EMPTY[filter]}
            action={filter === 'ALL' ? { label: 'Post a list', onPress: () => startPost({}) } : undefined}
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
        testID="my-posts-list"
      />
    );
  }

  return (
    <View className="flex-1 bg-white">
      <SafeAreaView edges={['top']} className="gap-4 pb-3">
        <View className="flex-row items-center gap-3 px-5 pt-2">
          <IconButton icon="chevron-left" accessibilityLabel="Back" onPress={() => router.back()} testID="back" />
          <Text variant="title" accessibilityRole="header">
            My posts
          </Text>
        </View>
        <FilterTabs value={filter} onChange={setFilter} />
      </SafeAreaView>
      <View className="flex-1">{body}</View>
    </View>
  );
}
