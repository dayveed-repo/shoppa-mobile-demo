import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Text } from '@/components/ui/Text';

export type AuthScreenProps = {
  title: string;
  subtitle?: string;
  /** Sign-up step (1 to 3); leave out on Log in. */
  step?: number;
  children: ReactNode;
  /** The bottom area (Continue button, links). Rides above the keyboard. */
  footer: ReactNode;
};

/**
 * Layout shared by the sign-up and Log in screens (Figma "Create account"):
 * back button and steps, title block, then the form 40 px below. The back
 * button is hidden when there's nothing to go back to (the first screen).
 */
export function AuthScreen({ title, subtitle, step, children, footer }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  // A pushed screen first renders before its navigator lists it, so check
  // again once it's focused (the push has landed by then).
  const navigation = useNavigation();
  const [canGoBack, setCanGoBack] = useState(() => navigation.canGoBack());
  useFocusEffect(useCallback(() => setCanGoBack(navigation.canGoBack()), [navigation]));

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <KeyboardAwareScrollView
        bottomOffset={120}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-10 px-5 pb-8 pt-2.5"
      >
        <View className="gap-5">
          <View className="h-8 flex-row items-center justify-between">
            {canGoBack ? (
              <IconButton icon="chevron-left" accessibilityLabel="Go back" onPress={() => router.back()} />
            ) : (
              <View />
            )}
            {step ? <ProgressSteps current={step} /> : null}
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
