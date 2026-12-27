import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colors, motion } from '@/theme/tokens';

import { Text } from './Text';

// The Shoppa bag from the splash logo, on a 36 x 36 grid.
const BAG_BODY =
  'M5.91514 7.31287C6.01396 5.73176 7.32511 4.5 8.9093 4.5H27.0909C28.6751 4.5 29.9863 5.73176 30.0851 7.31287L31.3976 28.3129C31.5055 30.04 30.1339 31.5 28.4034 31.5H7.5968C5.86634 31.5 4.4947 30.04 4.60264 28.3129L5.91514 7.31287Z';
const BAG_HANDLE = 'M13.5 12C13.5 14.5 15.5 16.5 18 16.5C20.5 16.5 22.5 14.5 22.5 12';
// Handle box on the 36 grid, stroke included: x 12-24, y 10.5-18.
const HANDLE_BOX = { x: 12, y: 10.5, w: 12, h: 7.5 };

/** Ease-in-out curve from the approved mockup: cubic-bezier(.45, 0, .55, 1). */
const breathEasing = Easing.bezier(0.45, 0, 0.55, 1);

export type BrandLoaderProps = {
  /** First line under the bag, e.g. "Loading your lists…". Full-screen only. */
  message?: string;
  /** Replaces `message` once the wait passes 3 s. */
  slowMessage?: string;
  /** `screen` (default): 88 px bag centred in the space. `compact`: 24 px bag, no text. */
  size?: 'screen' | 'compact';
  /** Wait before appearing so fast loads never flash it. Default 300 ms. */
  delayMs?: number;
  testID?: string;
};

const SLOW_AFTER_MS = 3000;

/**
 * The Shoppa loading animation: the brand bag breathes (squash and return),
 * its handle flattens and curves back, and the purple lightens at the midpoint.
 * One loop is 1.4 s. With Reduce Motion on it only fades gently.
 */
export function BrandLoader({
  message,
  slowMessage = 'Still working, almost there…',
  size = 'screen',
  delayMs = motion.loaderDelay,
  testID = 'brand-loader',
}: BrandLoaderProps) {
  const [visible, setVisible] = useState(delayMs <= 0);
  const [slow, setSlow] = useState(false);
  const compact = size === 'compact';

  useEffect(() => {
    if (delayMs <= 0) return;
    const show = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(show);
  }, [delayMs]);

  useEffect(() => {
    if (!visible || compact || !message) return;
    const later = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(later);
  }, [visible, compact, message]);

  const label = message ? (slow ? slowMessage : message) : 'Loading';

  if (!visible) {
    return <View testID={`${testID}-pending`} className={compact ? 'h-6 w-6' : 'grow'} />;
  }

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      // `grow`, not `flex-1`, so it never collapses inside a scroll view.
      className={compact ? 'items-center justify-center' : 'grow items-center justify-center gap-4 px-5'}
    >
      <Bag size={compact ? 24 : 88} />
      {!compact && message ? (
        <Text variant="body-sm" className="text-center text-grey-300">
          {label}
        </Text>
      ) : null}
    </View>
  );
}

function Bag({ size }: { size: number }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const k = size / 36;

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: motion.loop / 2, easing: breathEasing }),
      -1,
      true,
    );
  }, [progress]);

  const bodyStyle = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: 1 - progress.value * 0.4 }
      : { transform: [{ scaleX: 1 + progress.value * 0.07 }, { scaleY: 1 - progress.value * 0.07 }] },
  );
  const tintStyle = useAnimatedStyle(() => ({ opacity: reduceMotion ? 0 : progress.value }));
  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: reduceMotion ? 1 : 1 - progress.value * 0.75 }],
  }));

  return (
    <View testID={reduceMotion ? 'brand-loader-reduced' : 'brand-loader-breathe'} style={{ alignItems: 'center' }}>
      <Animated.View style={[{ width: size, height: size, transformOrigin: 'bottom' }, bodyStyle]}>
        <Svg width={size} height={size} viewBox="0 0 36 36" style={{ position: 'absolute' }}>
          <Path d={BAG_BODY} fill={colors.primary} />
        </Svg>
        <Animated.View style={[{ position: 'absolute', width: size, height: size }, tintStyle]}>
          <Svg width={size} height={size} viewBox="0 0 36 36">
            <Path d={BAG_BODY} fill={colors['primary-muted']} />
          </Svg>
        </Animated.View>
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: HANDLE_BOX.x * k,
              top: HANDLE_BOX.y * k,
              width: HANDLE_BOX.w * k,
              height: HANDLE_BOX.h * k,
              transformOrigin: 'top',
            },
            handleStyle,
          ]}
        >
          <Svg
            width={HANDLE_BOX.w * k}
            height={HANDLE_BOX.h * k}
            viewBox={`${HANDLE_BOX.x} ${HANDLE_BOX.y} ${HANDLE_BOX.w} ${HANDLE_BOX.h}`}
          >
            <Path d={BAG_HANDLE} fill="none" stroke={colors.white} strokeWidth={3} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </Animated.View>
      {size >= 48 ? (
        <View
          className="mt-1 rounded-full bg-primary opacity-30"
          style={{ width: size * 0.55, height: 6 }}
        />
      ) : null}
    </View>
  );
}
