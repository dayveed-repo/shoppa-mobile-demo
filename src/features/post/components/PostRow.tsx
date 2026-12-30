import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';

import { formatPostDate } from '../format-date';
import { formatMoney } from '../money';
import type { PostSummary } from '../post-api';

import { BagBadge } from './BagBadge';
import { POST_STATUS_LOOK, StatusChip } from './StatusChip';

export const itemCountLabel = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`;

/**
 * One post on My posts (mockup A2, styled like the Figma Messages list): bag,
 * category and date, budget and item count with the status, then the address.
 * Long text stays on one line and ends in "…".
 */
export function PostRow({ post, onPress }: { post: PostSummary; onPress: () => void }) {
  const budget = formatMoney(post.budgetAmount, post.currency);
  const items = itemCountLabel(post.itemCount);
  const date = formatPostDate(post.createdAt);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${post.category}, ${budget}, ${items}, ${POST_STATUS_LOOK[post.status].label.toLowerCase()}, ${date}`}
      testID={`post-row-${post.id}`}
      className="flex-row gap-3 border-b border-grey-25 px-5 py-4"
    >
      <BagBadge />
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-3">
          <Text weight="medium" numberOfLines={1} className="flex-1">
            {post.category}
          </Text>
          <Text variant="caption" className="text-grey-200">
            {date}
          </Text>
        </View>
        <View className="flex-row items-center gap-3">
          <Text variant="body-sm" numberOfLines={1} className="flex-1 text-grey-400">
            {`${budget} · ${items}`}
          </Text>
          <StatusChip status={post.status} />
        </View>
        <View className="flex-row items-center gap-1">
          <Icon name="location" size={14} color="grey-200" />
          <Text variant="caption" numberOfLines={1} className="flex-1 text-grey-300">
            {post.deliveryAddress}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
