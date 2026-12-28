import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { FullDetailsSheet } from '@/features/post/components/FullDetailsSheet';
import { PostSummaryCard } from '@/features/post/components/PostSummaryCard';
import { useMyPost } from '@/features/post/use-my-post';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';

/** A buyer's post (mockup C2): summary on top, then its offers. Full details open in a sheet (C3). */
export default function MyPost() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useMyPost(id);
  const [detailsOpen, setDetailsOpen] = useState(false);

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
      <ScrollView contentContainerClassName="grow pb-10">
        <PostSummaryCard post={post} onViewDetails={() => setDetailsOpen(true)} />
        <View className="flex-1 gap-3 px-5 pt-6">
          <Text variant="title" accessibilityRole="header">
            Offers
          </Text>
          <View className="rounded-2xl bg-white">
            <EmptyState
              icon="message"
              title="No offers yet"
              message="Shoppers can see your list. Their offers will show up here."
              testID="offers-empty"
            />
          </View>
        </View>
      </ScrollView>
      <FullDetailsSheet post={post} visible={detailsOpen} onClose={() => setDetailsOpen(false)} />
    </View>
  );
}
