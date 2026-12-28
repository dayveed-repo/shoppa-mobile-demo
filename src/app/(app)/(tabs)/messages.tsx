import { View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { TabHeader } from '@/components/ui/TabHeader';

/** Placeholder until chat is planned. */
export default function MessagesTab() {
  return (
    <View className="flex-1 bg-white">
      <TabHeader title="Messages" />
      <EmptyState
        icon="message"
        title="No messages yet"
        message="When a shopper makes an offer on your list, you'll chat here."
      />
    </View>
  );
}
