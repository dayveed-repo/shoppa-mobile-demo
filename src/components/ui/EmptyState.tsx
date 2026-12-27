import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './Icon';
import { Pill } from './Pill';
import { Text } from './Text';

export type EmptyStateAction = {
  label: string;
  onPress: () => unknown;
};

type StateLayoutProps = {
  icon: IconName;
  tone: 'neutral' | 'danger';
  title: string;
  message: string;
  children?: ReactNode;
  testID?: string;
};

/** Shared layout for empty and error states: same shape everywhere, only copy and icon change. */
export function StateLayout({ icon, tone, title, message, children, testID }: StateLayoutProps) {
  const reduceMotion = useReducedMotion();
  const float = useSharedValue(0);

  useEffect(() => {
    float.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [float]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reduceMotion ? 0 : -4 * float.value }],
  }));

  return (
    // `grow`, not `flex-1`: fills a screen, but sizes to its content inside a
    // card or scroll view (flex-1 starts at zero height and collapses there).
    <View testID={testID} className="grow items-center justify-center gap-2.5 px-8 py-10">
      <Animated.View style={floatStyle}>
        <View
          className={cn(
            'mb-1.5 h-16 w-16 items-center justify-center rounded-full',
            tone === 'danger' ? 'bg-danger-soft' : 'bg-grey-25',
          )}
        >
          <Icon name={icon} size={28} color={tone === 'danger' ? 'danger' : 'grey-150'} />
        </View>
      </Animated.View>
      <Text weight="semibold" className="text-center" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="body-sm" className="text-center text-grey-300">
        {message}
      </Text>
      {children ? <View className="mt-2">{children}</View> : null}
    </View>
  );
}

export type EmptyStateProps = {
  icon: IconName;
  /** Short, specific to the screen, e.g. "No lists yet". */
  title: string;
  /** One line that says what to do next. */
  message: string;
  /** Optional next step, e.g. "Post a list". */
  action?: EmptyStateAction;
  testID?: string;
};

/** Shown when a list or page has nothing in it yet. */
export function EmptyState({ icon, title, message, action, testID = 'empty-state' }: EmptyStateProps) {
  return (
    <StateLayout icon={icon} tone="neutral" title={title} message={message} testID={testID}>
      {action ? <Pill label={action.label} onPress={action.onPress} variant="solid" /> : null}
    </StateLayout>
  );
}
