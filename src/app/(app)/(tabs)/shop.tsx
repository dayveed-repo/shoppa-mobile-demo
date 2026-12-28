import { View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { TabHeader } from '@/components/ui/TabHeader';

/** Placeholder until the shopper side is planned. */
export default function ShopTab() {
  return (
    <View className="flex-1 bg-white">
      <TabHeader title="Shop" />
      <EmptyState
        icon="store"
        title="Shopping is coming soon"
        message="Soon you'll be able to make offers on other people's lists here."
      />
    </View>
  );
}
