import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Mask, Rect } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors } from '@/theme/tokens';

import { useLaunch } from './launch-context';
import { launchTimeline as t } from './launch-timeline';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const BAG = 36;
/** Figma frame 1: the bag's centre sits 22 px above the screen's centre (y 400 of 844). */
const BAG_ABOVE_CENTRE = 22;
const ease = Easing.bezier(0.45, 0, 0.55, 1);
const easeOut = Easing.out(Easing.cubic);

/**
 * The animated launch screen (Figma "Splash Screen" frame 1), drawn over the
 * app until the session is known: the bag drops in, "Shoppa" rises, and the
 * bag breathes if loading takes longer. Then it hands over: signed out, the
 * logo slides onto onboarding's bag; signed in, the bag zooms through as the
 * purple opens in a circle onto the Post tab. Reduce Motion: fades only.
 */
export function LaunchSplash() {
  const { phase, target, anchor } = useLaunch();
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();

  const centreX = width / 2;
  const bagCentreY = height / 2 - BAG_ABOVE_CENTRE;
  const coverRadius = Math.hypot(Math.max(centreX, width - centreX), Math.max(bagCentreY, height - bagCentreY));

  const bagY = useSharedValue(reduceMotion ? 0 : -t.bag.dropFrom);
  const bagOpacity = useSharedValue(0);
  const squash = useSharedValue(0);
  const breathe = useSharedValue(0);
  const nameY = useSharedValue(reduceMotion ? 0 : t.name.rise);
  const nameOpacity = useSharedValue(0);
  const logoShiftX = useSharedValue(0);
  const logoShiftY = useSharedValue(0);
  const zoom = useSharedValue(1);
  const hole = useSharedValue(0);
  const layerOpacity = useSharedValue(1);

  // The logo: drop, squash on landing, then the name rises.
  useEffect(() => {
    if (reduceMotion) {
      bagOpacity.value = withTiming(1, { duration: t.reducedFadeMs });
      nameOpacity.value = withTiming(1, { duration: t.reducedFadeMs });
      return;
    }
    bagY.value = withDelay(t.bag.delay, withSpring(0, { damping: 12, stiffness: 180 }));
    bagOpacity.value = withDelay(t.bag.delay, withTiming(1, { duration: t.bag.fadeMs }));
    squash.value = withDelay(
      t.bag.delay + t.bag.landsAt,
      withSequence(
        withTiming(1, { duration: t.bag.squashMs / 2, easing: easeOut }),
        withTiming(0, { duration: t.bag.squashMs / 2, easing: easeOut }),
      ),
    );
    nameY.value = withDelay(t.name.delay, withTiming(0, { duration: t.name.durationMs, easing: easeOut }));
    nameOpacity.value = withDelay(t.name.delay, withTiming(1, { duration: t.name.durationMs, easing: easeOut }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the logo plays once, on mount
  }, []);

  // Still loading after the minimum: breathe until the session is known.
  useEffect(() => {
    if (phase !== 'logo' || reduceMotion) return;
    const timer = setTimeout(() => {
      breathe.value = withRepeat(withTiming(1, { duration: t.breatheLoop / 2, easing: ease }), -1, true);
    }, t.logoMin);
    return () => clearTimeout(timer);
  }, [phase, reduceMotion, breathe]);

  // The hand-over.
  useEffect(() => {
    if (phase !== 'handover' || !target) return;
    cancelAnimation(breathe);
    breathe.value = withTiming(0, { duration: 150 });

    if (target === 'signedOut') {
      if (reduceMotion) return;
      logoShiftX.value = withTiming(anchor ? anchor.x - centreX : 0, { duration: t.toOnboardingMs, easing: ease });
      logoShiftY.value = withTiming(anchor ? anchor.y - bagCentreY : t.toOnboardingShift, {
        duration: t.toOnboardingMs,
        easing: ease,
      });
      nameOpacity.value = withTiming(0, { duration: t.toOnboardingMs / 2 });
      return;
    }

    if (reduceMotion) {
      layerOpacity.value = withTiming(0, { duration: t.reducedFadeMs });
      return;
    }
    zoom.value = withTiming(t.zoomTo, { duration: t.toAppMs, easing: ease });
    bagOpacity.value = withTiming(0, { duration: t.toAppMs * 0.6, easing: ease });
    nameOpacity.value = withTiming(0, { duration: t.toAppMs / 3 });
    hole.value = withTiming(coverRadius, { duration: t.toAppMs, easing: ease });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the hand-over starts
  }, [phase, target]);

  // The bag moves and zooms from its centre; it squashes and breathes from its base.
  const bagStyle = useAnimatedStyle(() => ({
    opacity: bagOpacity.value,
    transform: [{ translateX: logoShiftX.value }, { translateY: bagY.value + logoShiftY.value }, { scale: zoom.value }],
  }));
  const squashStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 + squash.value * 0.08 + breathe.value * 0.07 },
      { scaleY: 1 - squash.value * 0.1 - breathe.value * 0.07 },
    ],
  }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: nameOpacity.value,
    transform: [{ translateX: logoShiftX.value }, { translateY: nameY.value + logoShiftY.value }],
  }));
  const layerStyle = useAnimatedStyle(() => ({ opacity: layerOpacity.value }));
  const holeProps = useAnimatedProps(() => ({ r: hole.value }));

  if (phase === 'done') return null;

  const handingOver = phase === 'handover';
  // Signed out, onboarding under the splash is the same purple and builds in
  // around the logo, so the splash drops its own background.
  const background =
    handingOver && target === 'signedOut' ? null : handingOver && target === 'signedIn' && !reduceMotion ? (
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} testID="launch-reveal">
        <Defs>
          <Mask id="launch-hole" x={0} y={0} width={width} height={height} maskUnits="userSpaceOnUse">
            <Rect width={width} height={height} fill={colors.white} />
            <AnimatedCircle cx={centreX} cy={bagCentreY} animatedProps={holeProps} fill={colors.black} />
          </Mask>
        </Defs>
        <Rect width={width} height={height} fill={colors.primary} mask="url(#launch-hole)" />
      </Svg>
    ) : (
      <View style={StyleSheet.absoluteFill} className="bg-primary" />
    );

  return (
    <Animated.View
      testID="launch-splash"
      pointerEvents={handingOver ? 'none' : 'auto'}
      accessible={!handingOver}
      accessibilityLabel="Shoppa is starting"
      style={[StyleSheet.absoluteFill, layerStyle]}
    >
      {background}
      <Animated.View style={[{ position: 'absolute', left: centreX - BAG / 2, top: bagCentreY - BAG / 2 }, bagStyle]}>
        <Animated.View style={[{ transformOrigin: 'bottom' }, squashStyle]}>
          <Icon name="bag-filled" size={BAG} color="white" testID="launch-bag" />
        </Animated.View>
      </Animated.View>
      <Animated.View
        style={[
          { position: 'absolute', left: 0, right: 0, top: bagCentreY + BAG / 2 + 8, alignItems: 'center' },
          nameStyle,
        ]}
      >
        <Text variant="display" className="text-white">
          Shoppa
        </Text>
      </Animated.View>
    </Animated.View>
  );
}
