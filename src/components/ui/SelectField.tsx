import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type SelectFieldProps = {
  label: string;
  /** Chosen value; empty shows the placeholder. */
  value?: string | null;
  placeholder: string;
  /** Opens the picker (usually a bottom sheet). */
  onPress: () => void;
  error?: string | null;
  disabled?: boolean;
  /** Grey box with an icon before the value (Figma address field: a pin). */
  icon?: IconName;
  /** Chevron at the end. Default true; the address field has none. */
  chevron?: boolean;
  /** Lines of value before it's cut off. Default 1; the address shows 2. */
  lines?: number;
  testID?: string;
};

/** Labelled 56 px field that opens a picker (Figma "Dropdown"). */
export function SelectField({
  label,
  value,
  placeholder,
  onPress,
  error,
  disabled = false,
  icon,
  chevron = true,
  lines = 1,
  testID,
}: SelectFieldProps) {
  return (
    <View className="gap-1.5 self-stretch">
      <Text variant="body-sm" weight="semibold">
        {label}
      </Text>
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        accessibilityState={{ disabled }}
        className={cn(
          'min-h-14 flex-row items-stretch overflow-hidden rounded-lg border bg-grey-25',
          error ? 'border-danger' : 'border-grey-25',
          disabled && 'opacity-60',
        )}
      >
        {icon ? (
          <View className="w-12 items-center justify-center bg-grey-50">
            <Icon name={icon} size={16} color="grey-200" />
          </View>
        ) : null}
        <View className="flex-1 flex-row items-center gap-3 px-4 py-4">
          <Text
            variant="body-sm"
            weight="medium"
            numberOfLines={lines}
            className={cn('flex-1', value ? 'text-ink' : 'text-grey-200')}
          >
            {value || placeholder}
          </Text>
          {chevron ? <Icon name="chevron-down" size={16} color="grey-300" /> : null}
        </View>
      </Pressable>
      {error ? (
        <Text variant="caption" className="text-danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
