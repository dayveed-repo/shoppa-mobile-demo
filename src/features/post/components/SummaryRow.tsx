import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';

export type SummaryRowProps = {
  /** An icon, or `naira` for the ₦ sign (Figma draws it as a glyph). */
  icon: IconName | 'naira';
  children: ReactNode;
  /** Smaller grey line under the text, e.g. the instalment split. */
  detail?: string;
  /** Shows the chevron and makes the row a button (go back and change it). */
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

/** One line of the review screen (Figma "Ready to get offers?"): grey icon, text, optional chevron. */
export function SummaryRow({ icon, children, detail, onPress, accessibilityLabel, testID }: SummaryRowProps) {
  const body = (
    <View className="flex-row items-start gap-2">
      <View className="h-6 w-6 items-center justify-center">
        {icon === 'naira' ? (
          <Text variant="body-lg" weight="semibold" className="text-grey-200">
            ₦
          </Text>
        ) : (
          <Icon name={icon} size={20} color="grey-200" />
        )}
      </View>
      <View className="flex-1 gap-0.5">
        <Text weight="medium">{children}</Text>
        {detail ? (
          <Text variant="body-sm" className="text-grey-300">
            {detail}
          </Text>
        ) : null}
      </View>
      {onPress ? <Icon name="chevron-right" size={20} color="grey-200" /> : null}
    </View>
  );

  if (!onPress) return <View testID={testID}>{body}</View>;
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      {body}
    </Pressable>
  );
}
