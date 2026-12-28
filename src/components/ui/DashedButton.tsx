import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';
import type { colors } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { PressScale } from './PressScale';
import { Text } from './Text';

export type DashedButtonProps = {
  label: string;
  /** Lighter text after the label, e.g. "(optional)". */
  suffix?: string;
  icon: IconName;
  iconColor?: keyof typeof colors;
  /** Replaces the icon, e.g. a thumbnail of the chosen photo. */
  leading?: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

/** The 58 px dashed box from Figma "Upload" ("Add new item", "Add item image"). */
export function DashedButton({
  label,
  suffix,
  icon,
  iconColor = 'primary',
  leading,
  onPress,
  disabled = false,
  accessibilityLabel,
  testID,
}: DashedButtonProps) {
  return (
    <PressScale
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (suffix ? `${label} ${suffix}` : label)}
      accessibilityState={{ disabled }}
    >
      <View
        className={cn(
          'h-[58px] flex-row items-center justify-center gap-3 rounded-xl border-2 border-dashed border-grey-50',
          disabled && 'opacity-50',
        )}
      >
        {leading ?? <Icon name={icon} size={18} color={iconColor} />}
        <Text variant="body-sm" weight="semibold">
          {label}
          {suffix ? <Text variant="body-sm" weight="semibold" className="text-grey-200">{` ${suffix}`}</Text> : null}
        </Text>
      </View>
    </PressScale>
  );
}
