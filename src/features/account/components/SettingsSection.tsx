import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

/** A grey label over a group of rows (Figma Account: "Account", "Security", "Help & Feedback"). */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text variant="body-sm" weight="medium" className="text-grey-200" accessibilityRole="header">
        {title}
      </Text>
      <View className="gap-6">{children}</View>
    </View>
  );
}
