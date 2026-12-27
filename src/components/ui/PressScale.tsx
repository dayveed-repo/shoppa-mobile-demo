import type { ReactNode } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

type PressScaleProps = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode;
  /** Classes for the outer touch target (width, self alignment). */
  className?: string;
};

/** Pressable that scales its content to 0.97 while held (150 ms). */
export function PressScale({ children, className, onPressIn, onPressOut, ...props }: PressScaleProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      className={className}
      onPressIn={(e) => {
        if (!reduceMotion) scale.value = withTiming(0.97, { duration: motion.fast });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withTiming(1, { duration: motion.fast });
        onPressOut?.(e);
      }}
      {...props}
    >
      <Animated.View style={style}>{children}</Animated.View>
    </Pressable>
  );
}
