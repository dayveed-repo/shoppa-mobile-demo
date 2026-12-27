import { View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './Icon';
import { PressScale } from './PressScale';

export type IconButtonProps = {
  icon: IconName;
  /** Required: icon-only buttons need a spoken name. */
  accessibilityLabel: string;
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
};

/** 32 px round grey button from the Figma "Page action button" (back, close, more). */
export function IconButton({ icon, accessibilityLabel, onPress, disabled = false, testID }: IconButtonProps) {
  return (
    <PressScale
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
    >
      <View className={cn('h-8 w-8 items-center justify-center rounded-full bg-grey-25', disabled && 'opacity-40')}>
        <Icon name={icon} size={28} color="ink" />
      </View>
    </PressScale>
  );
}
