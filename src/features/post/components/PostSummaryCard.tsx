import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';

import { formatPostDate } from '../format-date';
import { formatMoney, PAYMENT_TYPE_LABEL } from '../money';
import type { Post } from '../post-api';

import { BagBadge } from './BagBadge';
import { itemCountLabel } from './PostRow';
import { StatusChip } from './StatusChip';

/** The details line under the budget: "4 items · 2 Instalments · 28 Dec 2026, 14:24". */
export const postDetailsLine = (post: Post) =>
  [itemCountLabel(post.items.length), PAYMENT_TYPE_LABEL[post.paymentType], formatPostDate(post.createdAt)].join(
    ' · ',
  );

/**
 * The white card at the top of a post (mockup C2, after the Figma chat header):
 * back, "Your post" and status; bag, category and budget; the details line;
 * one "View full details" button (42 px, the chat header's pill height).
 */
export function PostSummaryCard({ post, onViewDetails }: { post: Post; onViewDetails: () => void }) {
  return (
    <SafeAreaView edges={['top']} className="gap-4 rounded-b-2xl bg-white px-5 pb-5">
      <View className="flex-row items-center justify-between pt-2">
        <View className="flex-row items-center gap-3">
          <IconButton icon="chevron-left" accessibilityLabel="Back" onPress={() => router.back()} testID="back" />
          <Text variant="title" accessibilityRole="header">
            Your post
          </Text>
        </View>
        <StatusChip status={post.status} />
      </View>

      <View className="flex-row items-center gap-3">
        <BagBadge />
        <View className="flex-1 gap-0.5">
          <Text weight="semibold" numberOfLines={1}>
            {post.category}
          </Text>
          <Text variant="body-sm" weight="medium" className="text-grey-400" testID="post-budget">
            {formatMoney(post.budgetAmount, post.currency)}
          </Text>
        </View>
      </View>

      <Text variant="body-sm" className="text-grey-200" testID="post-details-line">
        {postDetailsLine(post)}
      </Text>

      <PressScale onPress={onViewDetails} accessibilityRole="button" testID="view-full-details">
        <View className="items-center justify-center rounded-full bg-primary-soft" style={{ height: 42 }}>
          <Text variant="body-sm" weight="semibold" className="text-primary">
            View full details
          </Text>
        </View>
      </PressScale>
    </SafeAreaView>
  );
}
