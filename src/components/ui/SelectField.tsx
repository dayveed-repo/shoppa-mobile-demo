import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon } from './Icon';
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
  testID?: string;
};

/** Labelled 56 px field that opens a picker (Figma "Dropdown"). */
export function SelectField({ label, value, placeholder, onPress, error, disabled = false, testID }: SelectFieldProps) {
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
          'h-14 flex-row items-center gap-3 rounded-lg border bg-grey-25 px-4',
          error ? 'border-danger' : 'border-grey-25',
          disabled && 'opacity-60',
        )}
      >
        <Text
          variant="body-sm"
          weight="medium"
          numberOfLines={1}
          className={cn('flex-1', value ? 'text-ink' : 'text-grey-200')}
        >
          {value || placeholder}
        </Text>
        <Icon name="chevron-down" size={16} color="grey-300" />
      </Pressable>
      {error ? (
        <Text variant="caption" className="text-danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
