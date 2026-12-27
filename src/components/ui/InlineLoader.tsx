import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme/tokens';

type ColorToken = keyof typeof colors;

export type InlineLoaderProps = {
  /** A colour token name. Default `white` (for primary buttons). */
  color?: ColorToken;
  /** Dot diameter in px. Default 6. */
  size?: number;
  testID?: string;
};

const STEP = 160;

function Dot({ index, color, size }: { index: number; color: string; size: number }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      index * STEP,
      withRepeat(
        withSequence(
          withTiming(1, { duration: STEP * 2, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: STEP * 2, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: STEP }),
        ),
        -1,
      ),
    );
  }, [index, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.35 + progress.value * 0.65,
    transform: reduceMotion ? [] : [{ translateY: -progress.value * 3 }],
  }));

  return (
    <Animated.View
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]}
    />
  );
}

/** Three dots that pulse in turn. Used inside buttons and for small inline waits. */
export function InlineLoader({ color = 'white', size = 6, testID = 'inline-loader' }: InlineLoaderProps) {
  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.75 }}
    >
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} color={colors[color]} size={size} />
      ))}
    </View>
  );
}
