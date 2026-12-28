import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { motion } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ToastTone = 'error' | 'info';

export type ToastProps = {
  message: string | null;
  tone?: ToastTone;
  /** Replaces the tone's icon, e.g. `message` for "Chat is coming soon". */
  icon?: IconName;
  testID?: string;
};

const TONE = {
  error: { box: 'bg-danger', icon: 'alert' },
  info: { box: 'bg-ink-strong', icon: 'check-circle' },
} as const;

/**
 * The red pill at the top of the screen from Figma ("Incorrect Code"). Render
 * it where it should appear: inside a BottomSheet when the sheet is open,
 * because a sheet covers everything outside it. Drive it with `useToast`.
 */
export function Toast({ message, tone = 'error', icon: iconOverride, testID }: ToastProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withTiming(message ? 1 : 0, { duration: motion.fast * 2 });
  }, [message, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: reduceMotion ? 0 : (1 - shown.value) * -16 }],
  }));

  if (!message) return null;
  const { box } = TONE[tone];
  const icon = iconOverride ?? TONE[tone].icon;

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', top: insets.top + 10, left: 0, right: 0, alignItems: 'center', zIndex: 10 }, style]}
    >
      <View
        testID={testID}
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        className={cn('h-10 flex-row items-center gap-1.5 rounded-full py-2 pl-2.5 pr-3.5', box)}
      >
        <Icon name={icon} size={24} color="white" testID={testID ? `${testID}-icon-${icon}` : undefined} />
        <Text variant="body-sm" weight="semibold" className="text-white">
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

/** Shows a toast for `durationMs`, then hides it. A new one replaces the old. */
export function useToast(durationMs = 3000) {
  const [toast, setToast] = useState<{ message: string | null; tone: ToastTone; icon?: IconName }>({
    message: null,
    tone: 'error',
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setToast((current) => ({ ...current, message: null }));
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = 'error', icon?: IconName) => {
      clearTimeout(timer.current);
      setToast({ message, tone, icon });
      timer.current = setTimeout(hide, durationMs);
    },
    [durationMs, hide],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, show, hide };
}
