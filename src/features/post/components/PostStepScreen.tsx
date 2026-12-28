import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Text } from '@/components/ui/Text';

/** Category, items, note, budget, address. Review has no bar. */
export const POST_STEPS = 5;

export type PostStepScreenProps = {
  title: string;
  subtitle?: string;
  /** 1 to 5. */
  step: number;
  children: ReactNode;
  /** The bottom area (Continue). Rides above the keyboard. */
  footer: ReactNode;
};

/**
 * Layout shared by the create-post steps (Figma "Create post"): back button
 * and green progress bar, title block, then the form 40 px below.
 */
export function PostStepScreen({ title, subtitle, step, children, footer }: PostStepScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <KeyboardAwareScrollView
        bottomOffset={120}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-10 px-5 pb-8 pt-2.5"
      >
        <View className="gap-5">
          <View className="h-8 flex-row items-center justify-between">
            <IconButton icon="chevron-left" accessibilityLabel="Go back" onPress={() => router.back()} />
            <ProgressBar current={step} total={POST_STEPS} />
          </View>
          <View className="gap-1">
            <Text variant="display" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? (
              <Text variant="body-sm" className="text-grey-300">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {children}
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
        <View className="gap-4 bg-white px-5 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
          {footer}
        </View>
      </KeyboardStickyView>
    </SafeAreaView>
  );
}
