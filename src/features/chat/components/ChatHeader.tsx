import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { OfferStatusTag } from '@/features/post/components/OfferStatusTag';
import { ShopperAvatar } from '@/features/post/components/ShopperAvatar';
import { formatMoney } from '@/features/post/money';

import type { ConversationDetail } from '../chat-api';

function HeaderPill({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) {
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      className="flex-1"
    >
      <View className="items-center justify-center rounded-full bg-primary-soft" style={{ height: 42 }}>
        <Text variant="body-sm" weight="semibold" className="text-primary">
          {label}
        </Text>
      </View>
    </PressScale>
  );
}

/**
 * The chat's white header (Figma "Messages", approved mockup "Chat"): back,
 * the other person's photo and name, "…"; the post's category, the offer's
 * status once it isn't pending, and the budget; then "View details" and,
 * for the buyer of an offer that can still be paid, "Make Payment".
 */
export function ChatHeader({
  conversation,
  onViewDetails,
  onMakePayment,
  onMore,
}: {
  conversation: ConversationDetail;
  onViewDetails: () => void;
  onMakePayment: () => void;
  onMore: () => void;
}) {
  const { other, post } = conversation;
  const canPay = conversation.role === 'BUYER' && conversation.offer.status === 'PENDING' && !conversation.order;
  return (
    <SafeAreaView edges={['top']} className="gap-[18px] bg-white px-5 pb-3.5">
      <View className="flex-row items-start justify-between pt-2.5">
        <IconButton icon="chevron-left" accessibilityLabel="Back" onPress={() => router.back()} testID="back" />
        <View className="items-center gap-2">
          <ShopperAvatar name={other.name} avatarUrl={other.avatarUrl} size="sm" />
          <Text variant="body-sm" weight="semibold" accessibilityRole="header" numberOfLines={1}>
            {other.name}
          </Text>
        </View>
        <IconButton icon="dots" accessibilityLabel="More options" onPress={onMore} testID="chat-more" />
      </View>

      <View className="flex-row items-center gap-2.5">
        <Icon name="bag" size={20} color="grey-100" />
        <Text variant="body-sm" weight="medium" numberOfLines={1} className="shrink">
          {post.category}
        </Text>
        <OfferStatusTag status={conversation.offer.status} />
        <View className="flex-1" />
        <Text variant="body-sm" weight="semibold" testID="chat-budget">
          {formatMoney(post.budgetAmount, post.currency)}
        </Text>
      </View>

      <View className="flex-row gap-2.5">
        <HeaderPill label="View details" onPress={onViewDetails} testID="chat-view-details" />
        {canPay ? (
          <HeaderPill label="Make Payment" onPress={onMakePayment} testID="chat-make-payment" />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
