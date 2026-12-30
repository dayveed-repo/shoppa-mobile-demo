import { Pressable, Switch, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Text } from '@/components/ui/Text';
import { colors } from '@/theme/tokens';

export type SettingsRowProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** "Soon" beside the chevron for rows whose feature isn't built yet. */
  soon?: boolean;
  /** A switch in place of the chevron; tapping the row or the switch calls `onPress`. */
  switchValue?: boolean;
  /** Shows the shared loader in place of the chevron and blocks taps. */
  loading?: boolean;
  testID?: string;
};

/**
 * One Figma Account row: grey icon, label, then a chevron or a switch.
 * The whole 44 px row is the touch target.
 */
export function SettingsRow({
  icon,
  label,
  onPress,
  soon = false,
  switchValue,
  loading = false,
  testID,
}: SettingsRowProps) {
  const hasSwitch = switchValue !== undefined;
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole={hasSwitch ? 'switch' : 'button'}
      accessibilityLabel={soon ? `${label}, coming soon` : label}
      accessibilityState={hasSwitch ? { checked: switchValue } : { busy: loading, disabled: loading }}
      className="h-11 flex-row items-center justify-between active:opacity-60"
      testID={testID}
    >
      <View className="flex-1 flex-row items-center gap-2.5">
        <Icon name={icon} color="grey-100" />
        <Text weight="semibold" className="text-ink" numberOfLines={1}>
          {label}
        </Text>
      </View>
      {hasSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onPress}
          trackColor={{ false: colors['grey-50'], true: colors.success }}
          ios_backgroundColor={colors['grey-50']}
          testID={testID ? `${testID}-switch` : undefined}
        />
      ) : loading ? (
        <View className="h-6 w-6 items-center justify-center" testID={testID ? `${testID}-loader` : undefined}>
          <InlineLoader color="grey-200" />
        </View>
      ) : (
        <View className="flex-row items-center gap-2">
          {soon ? (
            <Text variant="caption" className="text-grey-200">
              Soon
            </Text>
          ) : null}
          <Icon name="chevron-right" color="grey-200" />
        </View>
      )}
    </Pressable>
  );
}
