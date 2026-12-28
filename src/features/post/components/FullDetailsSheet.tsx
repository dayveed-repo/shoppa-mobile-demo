import { Image } from 'expo-image';
import { ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Text } from '@/components/ui/Text';

import { formatMoney, PAYMENT_TYPE_LABEL, paymentLabel } from '../money';
import type { Post } from '../post-api';

import { SummaryRow } from './SummaryRow';

type FullDetailsSheetProps = {
  post: Post;
  visible: boolean;
  onClose: () => void;
};

/** "Your list" (mockup C3): items with photos, note, budget with its split, delivery address. */
export function FullDetailsSheet({ post, visible, onClose }: FullDetailsSheetProps) {
  const split = post.instalments
    .map((part, index) => `${paymentLabel(index)} ${formatMoney(part.amount, post.currency)}`)
    .join(' · ');
  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.8} testID="full-details-sheet">
      <Text variant="title" accessibilityRole="header" className="mb-5 pr-12">
        Your list
      </Text>
      <ScrollView contentContainerClassName="gap-6 pb-10" showsVerticalScrollIndicator={false}>
        <View className="gap-3.5">
          <Text variant="body-sm" weight="medium" className="text-grey-150">
            {`Items (${post.items.length})`}
          </Text>
          {post.items.map((item) => (
            <View key={item.id} className="flex-row items-center gap-3.5" testID={`sheet-item-${item.name}`}>
              <View className="h-8 w-10 items-center justify-center overflow-hidden rounded-sm bg-grey-25">
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    contentFit="cover"
                    style={{ width: '100%', height: '100%' }}
                    accessibilityLabel={`Photo of ${item.name}`}
                  />
                ) : (
                  <View className="h-2.5 w-2.5 rounded-full bg-grey-50" />
                )}
              </View>
              <Text className="flex-1">{item.name}</Text>
            </View>
          ))}
        </View>

        <SummaryRow icon="document" testID="sheet-note">
          {post.note}
        </SummaryRow>
        <SummaryRow icon="naira" detail={split || undefined} testID="sheet-budget">
          {`${formatMoney(post.budgetAmount, post.currency)} · ${PAYMENT_TYPE_LABEL[post.paymentType]}`}
        </SummaryRow>
        <SummaryRow icon="location" testID="sheet-address">
          {post.deliveryAddress}
        </SummaryRow>
      </ScrollView>
    </BottomSheet>
  );
}
