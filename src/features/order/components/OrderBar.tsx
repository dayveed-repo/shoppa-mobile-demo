import { View } from 'react-native';

import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';

import type { Order } from '../order-api';
import { orderLine } from '../payment-plan';

/** One line under the chat header once the offer is paid (approved mockup "Order in chat"). */
export function OrderBar({ order, onViewDetails }: { order: Order; onViewDetails: () => void }) {
  const line = orderLine(order);
  return (
    <PressScale
      onPress={onViewDetails}
      accessibilityRole="button"
      accessibilityLabel={`${line}. View details`}
      testID="order-bar"
    >
      <View className="flex-row items-center justify-between gap-3 border-t border-grey-25 bg-white px-5 py-3">
        <Text variant="body-sm" weight="semibold" numberOfLines={1} className="flex-1" testID="order-line">
          {line}
        </Text>
        <Text variant="body-sm" weight="semibold" className="text-primary">
          View details
        </Text>
      </View>
    </PressScale>
  );
}
