import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

/** The centred day between messages: "Today", "Yesterday", "28 Dec 2026" (approved mockup "Chat"). */
export function DayLabel({ label }: { label: string }) {
  return (
    <View className="items-center py-2" accessibilityRole="header">
      <View className="rounded-full bg-white px-2.5 py-0.5">
        <Text variant="caption" className="text-grey-300">
          {label}
        </Text>
      </View>
    </View>
  );
}
