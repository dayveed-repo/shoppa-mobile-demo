import { useEffect, useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { launchTimeline as t } from './launch-timeline';

type RevealProps = {
  /** Play the build-in. False: shown and tappable at once. */
  intro: boolean;
  /** The splash has handed over; times count from here. */
  started: boolean;
  /** When this part appears, ms after the hand-over. */
  at: number;
  /** Rises this far into place. */
  rise?: number;
  /** Grows from this scale. */
  scaleFrom?: number;
  /** Settle with a spring instead of easing out. */
  spring?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: ReactNode;
};

const easeOut = Easing.out(Easing.cubic);

/**
 * One part of the onboarding build-in: fades in (and rises or grows) at its
 * time. It takes no taps and is hidden from screen readers until it starts to
 * appear. Reduce Motion: it only fades.
 */
export function Reveal({
  intro,
  started,
  at,
  rise = 0,
  scaleFrom = 1,
  spring = false,
  className,
  style,
  testID,
  children,
}: RevealProps) {
  const reduceMotion = useReducedMotion();
  const [live, setLive] = useState(!intro);
  const progress = useSharedValue(intro ? 0 : 1);

  useEffect(() => {
    if (!intro || !started) return;
    const to = reduceMotion
      ? withTiming(1, { duration: t.reducedFadeMs })
      : spring
        ? withSpring(1, { damping: 14, stiffness: 140 })
        : withTiming(1, { duration: t.intro.fadeMs, easing: easeOut });
    progress.value = withDelay(at, to);
    const timer = setTimeout(() => setLive(true), at);
    return () => clearTimeout(timer);
  }, [intro, started, at, spring, reduceMotion, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: Math.min(1, p),
      transform: reduceMotion
        ? [{ translateY: 0 }, { scale: 1 }]
        : [{ translateY: (1 - p) * rise }, { scale: scaleFrom + (1 - scaleFrom) * p }],
    };
  });

  return (
    <Animated.View
      testID={testID}
      className={className}
      pointerEvents={live ? 'auto' : 'none'}
      accessibilityElementsHidden={!live}
      importantForAccessibility={live ? 'auto' : 'no-hide-descendants'}
      style={[style, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}
