import { useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

import { FRAME, flowerCentre, flowers, type Flower } from './flower-paths';
import { launchTimeline as t } from './launch-timeline';

type FlowerFieldProps = {
  /** Bloom in one by one (launch). False: already in place. */
  intro?: boolean;
  /** The splash has handed over; the bloom counts from here. */
  started?: boolean;
};

/** The flowers start drifting once the last one has bloomed. */
const DRIFT_AFTER_INTRO = t.intro.flowersFrom + flowers.length * t.intro.flowerGap + 600;
const ease = Easing.bezier(0.45, 0, 0.55, 1);

/**
 * The flower shapes behind onboarding (white at 20%, Figma 21%). The 390 x 844
 * Figma frame is scaled to the screen width and pinned to the bottom, like the
 * screen's content, so the flowers keep their place around the photo on any
 * phone. On launch they bloom in one by one; afterwards each drifts and turns
 * slowly on a 12 s loop. Reduce Motion: they fade in and stay still.
 */
export function FlowerField({ intro = false, started = true }: FlowerFieldProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const scale = width / FRAME.width;
  const height = FRAME.height * scale;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={reduceMotion ? 'onboarding-flowers-still' : 'onboarding-flowers'}
      style={{ position: 'absolute', left: 0, bottom: 0, width, height }}
    >
      {flowers.map((flower, index) => (
        <FlowerLayer
          key={flower.id}
          flower={flower}
          index={index}
          scale={scale}
          width={width}
          height={height}
          intro={intro}
          started={started}
          reduceMotion={reduceMotion}
        />
      ))}
    </View>
  );
}

type FlowerLayerProps = {
  flower: Flower;
  index: number;
  scale: number;
  width: number;
  height: number;
  intro: boolean;
  started: boolean;
  reduceMotion: boolean;
};

function FlowerLayer({ flower, index, scale, width, height, intro, started, reduceMotion }: FlowerLayerProps) {
  const bloom = useSharedValue(intro ? 0 : 1);
  const drift = useSharedValue(0);
  const direction = index % 2 === 0 ? 1 : -1;
  const centre = flowerCentre(flower);

  useEffect(() => {
    if (!intro || !started) return;
    const at = t.intro.flowersFrom + index * t.intro.flowerGap;
    bloom.value = withDelay(
      at,
      reduceMotion ? withTiming(1, { duration: t.reducedFadeMs }) : withSpring(1, { damping: 14, stiffness: 120 }),
    );
  }, [intro, started, index, reduceMotion, bloom]);

  useEffect(() => {
    if (reduceMotion || (intro && !started)) return;
    const wait = (intro ? DRIFT_AFTER_INTRO : 0) + index * t.drift.stagger;
    drift.value = withDelay(wait, withRepeat(withTiming(1, { duration: t.drift.loopMs / 2, easing: ease }), -1, true));
    return () => cancelAnimation(drift);
  }, [intro, started, index, reduceMotion, drift]);

  const style = useAnimatedStyle(() => {
    const b = bloom.value;
    if (reduceMotion) return { opacity: Math.min(1, b), transform: [{ scale: 1 }] };
    return {
      opacity: Math.min(1, b),
      transform: [
        { translateX: drift.value * t.drift.offset * direction },
        { translateY: -drift.value * t.drift.offset },
        { rotate: `${(1 - b) * t.intro.flowerRotateFrom + drift.value * t.drift.degrees * direction}deg` },
        { scale: t.intro.flowerScaleFrom + (1 - t.intro.flowerScaleFrom) * b },
      ],
    };
  });

  return (
    <Animated.View
      testID={`flower-${flower.id}`}
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          width,
          height,
          transformOrigin: [centre.x * scale, centre.y * scale, 0],
        },
        style,
      ]}
    >
      <Svg width={width} height={height} viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}>
        <Path d={flower.d} transform={`matrix(${flower.transform.join(' ')})`} fill={colors.white} fillOpacity={0.2} />
      </Svg>
    </Animated.View>
  );
}
