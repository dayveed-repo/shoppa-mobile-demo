import { View } from 'react-native';

import { cn } from '@/lib/cn';

import { InlineLoader } from './InlineLoader';
import { PressScale } from './PressScale';
import { Text } from './Text';
import { usePendingPress } from './usePendingPress';

export type PillVariant = 'soft' | 'solid' | 'outline';

export type PillProps = {
  label: string;
  /** May return a promise: the pill shows the loader until it settles. */
  onPress?: () => unknown;
  loading?: boolean;
  disabled?: boolean;
  /**
   * `soft`: purple on primary-soft (default). `solid`: white on purple.
   * `outline`: ink on white with a grey-50 border (secondary actions, Try again).
   */
  variant?: PillVariant;
  testID?: string;
};

/** Compact action from the Figma "Pill" component (42 px, e.g. "Make Payment"). */
export function Pill({ label, onPress, loading = false, disabled = false, variant = 'soft', testID }: PillProps) {
  const { busy, handlePress } = usePendingPress(onPress, loading, disabled);
  const inactive = disabled || busy;
  const box = { soft: 'bg-primary-soft', solid: 'bg-primary', outline: 'border border-grey-50 bg-white' }[variant];
  const text = { soft: 'text-primary', solid: 'text-white', outline: 'text-ink' }[variant];
  const loader = ({ soft: 'primary', solid: 'white', outline: 'ink' } as const)[variant];

  return (
    <PressScale
      testID={testID}
      className="self-start"
      onPress={handlePress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy }}
    >
      <View
        className={cn(
          'h-[42px] flex-row items-center justify-center rounded-full px-3 py-1',
          box,
          disabled && 'opacity-40',
        )}
      >
        <Text
          variant="body-sm"
          weight="semibold"
          className={cn(text, busy && 'opacity-0')}
          numberOfLines={1}
        >
          {label}
        </Text>
        {busy ? (
          <View className="absolute inset-0 items-center justify-center">
            <InlineLoader color={loader} size={5} />
          </View>
        ) : null}
      </View>
    </PressScale>
  );
}
