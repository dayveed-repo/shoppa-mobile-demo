import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';

import type { ChatRole } from '../chat-api';

/** Where the message box was, once the offer is declined: the chat can be read but not added to. */
export function DeclinedNotice({ role }: { role: ChatRole }) {
  return (
    <SafeAreaView edges={['bottom']} className="border-t border-grey-50 bg-white">
      <View className="items-center gap-1 px-5 py-4" testID="declined-notice">
        <Text variant="body-sm" weight="semibold">
          This offer was declined
        </Text>
        <Text variant="caption" className="text-center text-grey-300">
          {role === 'BUYER'
            ? 'You paid another shopper’s offer on this post.'
            : 'The buyer paid another shopper’s offer. You can still read this chat.'}
        </Text>
      </View>
    </SafeAreaView>
  );
}
