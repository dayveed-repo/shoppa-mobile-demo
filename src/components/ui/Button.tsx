import { View } from 'react-native';

import { cn } from '@/lib/cn';
import type { colors } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { InlineError } from './InlineError';
import { InlineLoader } from './InlineLoader';
import { PressScale } from './PressScale';
import { Text } from './Text';
import { usePendingPress } from './usePendingPress';

export type ButtonVariant = 'primary' | 'white' | 'glass' | 'soft' | 'danger-outline';

type ColorToken = keyof typeof colors;

const variants: Record<
  ButtonVariant,
  { box: string; disabledBox: string; text: string; content: ColorToken }
> = {
  primary: { box: 'bg-primary', disabledBox: 'bg-primary/40', text: 'text-white', content: 'white' },
  white: { box: 'bg-white', disabledBox: 'bg-white opacity-40', text: 'text-ink-strong', content: 'ink-strong' },
  glass: { box: 'bg-white/25', disabledBox: 'bg-white/25 opacity-40', text: 'text-white', content: 'white' },
  soft: { box: 'bg-primary-soft', disabledBox: 'bg-primary-soft opacity-40', text: 'text-primary', content: 'primary' },
  // Figma Account "Logout": white with a thin grey edge and red words.
  'danger-outline': {
    box: 'border border-grey-50 bg-white',
    disabledBox: 'border border-grey-50 bg-white opacity-40',
    text: 'text-danger',
    content: 'danger',
  },
};

export type ButtonProps = {
  label: string;
  /** May return a promise: the button shows the loader until it settles. */
  onPress?: () => unknown;
  /** Busy state from outside, e.g. a mutation's `isPending`. */
  loading?: boolean;
  /** Shown next to the loader while busy, e.g. "Paying…". */
  loadingLabel?: string;
  disabled?: boolean;
  variant?: ButtonVariant;
  /** Leading icon, e.g. `apple` or `google`. */
  icon?: IconName;
  /** Plain-language error shown under the button (from getErrorMessage). */
  error?: string | null;
  /** Stretch to the container width. Default true. */
  fullWidth?: boolean;
  accessibilityHint?: string;
  testID?: string;
};

/** 56 px pill button from the Figma "Button Lg" component, with async handling. */
export function Button({
  label,
  onPress,
  loading = false,
  loadingLabel,
  disabled = false,
  variant = 'primary',
  icon,
  error,
  fullWidth = true,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { busy, handlePress } = usePendingPress(onPress, loading, disabled);
  const style = variants[variant];
  const inactive = disabled || busy;

  return (
    <View className={cn('gap-2', fullWidth ? 'self-stretch' : 'self-start')}>
      <PressScale
        testID={testID}
        onPress={handlePress}
        disabled={inactive}
        accessibilityRole="button"
        accessibilityLabel={busy && loadingLabel ? loadingLabel : label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: inactive, busy }}
      >
        <View
          className={cn(
            'h-14 flex-row items-center justify-center gap-2.5 rounded-full px-6',
            disabled ? style.disabledBox : style.box,
          )}
        >
          {/* The label stays in the layout while busy so the width never jumps. */}
          <View
            className={cn('flex-row items-center gap-2.5', busy && 'opacity-0')}
            importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}
          >
            {icon ? <Icon name={icon} size={20} color={style.content} /> : null}
            <Text weight="semibold" className={style.text} numberOfLines={1}>
              {label}
            </Text>
          </View>
          {busy ? (
            <View className="absolute inset-0 flex-row items-center justify-center gap-2">
              <InlineLoader color={style.content} />
              {loadingLabel ? (
                <Text weight="semibold" className={style.text} numberOfLines={1}>
                  {loadingLabel}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </PressScale>
      {error && !busy ? <InlineError message={error} /> : null}
    </View>
  );
}
