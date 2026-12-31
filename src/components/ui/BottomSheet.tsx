import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './IconButton';

export type BottomSheetProps = {
  visible: boolean;
  /** Close button, tap on the dim, or the Android back button. */
  onClose: () => void;
  children: ReactNode;
  /** Floats above the sheet, e.g. a Toast. */
  overlay?: ReactNode;
  /** Sheet height as a share of the screen. Figma's code sheet: 0.71. */
  heightRatio?: number;
  closeLabel?: string;
  /** Hide the round close button when the sheet has its own header action (Figma "Instalments"). */
  showClose?: boolean;
  /**
   * For sheets with a text field: while the keyboard is open the sheet sits
   * on top of it and shrinks to the space left, so its bottom button stays
   * reachable.
   */
  avoidKeyboard?: boolean;
  testID?: string;
};

const DURATION = 280;

/*
 * How many sheets are on screen, including one still sliding away. iOS can
 * present only one modal at a time: opening a sheet while another is closing
 * leaves an invisible modal that swallows every touch (the app "freezes").
 * So a sheet asked to open waits until the others are gone, then slides up.
 */
let sheetsShown = 0;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSheetsShown = () => sheetsShown;
function changeSheetsShown(by: number) {
  sheetsShown += by;
  listeners.forEach((listener) => listener());
}

/**
 * The white sheet that slides up over a dimmed screen (Figma: "Modal" on the
 * Create Account screens). The dim is the `overlay` token. Reduce Motion
 * swaps the slide for a fade. Going from one sheet to another (Pay → Top up)
 * closes the first, then opens the second once it has gone.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  overlay,
  heightRatio = 0.71,
  closeLabel = 'Close',
  showClose = true,
  avoidKeyboard = false,
  testID,
}: BottomSheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboard = useReanimatedKeyboardAnimation();
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);
  const shown = useSyncExternalStore(subscribe, getSheetsShown);
  // Already open, or nothing else on screen: show now. Otherwise wait.
  const show = visible && (mounted || shown === 0);

  useEffect(() => {
    if (!mounted) return;
    changeSheetsShown(1);
    return () => changeSheetsShown(-1);
  }, [mounted]);

  useEffect(() => {
    if (show) {
      setMounted(true);
      progress.value = withTiming(1, { duration: DURATION });
    } else {
      progress.value = withTiming(0, { duration: DURATION }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [show, progress]);

  const dimStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const sheetStyle = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: progress.value }
      : { transform: [{ translateY: (1 - progress.value) * height }] },
  );
  const fitStyle = useAnimatedStyle(() => {
    const full = height * heightRatio;
    if (!avoidKeyboard) return { bottom: 0, height: full };
    // iOS reports the keyboard height as a negative number.
    const lift = Math.abs(keyboard.height.value);
    return { bottom: lift, height: Math.min(full, height - lift - insets.top) };
  });

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[{ flex: 1 }, dimStyle]} className="bg-overlay">
        <Pressable
          className="flex-1"
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          testID={testID ? `${testID}-dim` : undefined}
        />
      </Animated.View>

      {/* Screen readers stay inside the sheet and its overlay (e.g. the toast),
          not the dimmed screen behind. */}
      <View accessibilityViewIsModal pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <Animated.View
          testID={testID}
          style={[{ position: 'absolute', left: 0, right: 0 }, fitStyle, sheetStyle]}
          className="bg-white"
        >
          {showClose ? (
            <View className="absolute right-5 top-5 z-10">
              <IconButton icon="close" accessibilityLabel={closeLabel} onPress={onClose} />
            </View>
          ) : null}
          <View className="flex-1 px-5 pt-[31px]">{children}</View>
        </Animated.View>

        {overlay}
      </View>
    </Modal>
  );
}
