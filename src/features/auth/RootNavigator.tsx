import { Stack } from 'expo-router';
import { View } from 'react-native';

import { LaunchProvider } from '@/features/onboarding/launch-context';
import { LaunchSplash } from '@/features/onboarding/LaunchSplash';

import { useSession } from './session-provider';

type RootNavigatorProps = {
  /** Draw the launch splash over the app on start. Default true; screen tests turn it off. */
  launch?: boolean;
};

/**
 * Signed-in users see `(app)`, signed-out users `(auth)` (onboarding first).
 * When the session changes, Expo Router moves to the first screen the user
 * may see. The launch splash covers the app while the stored session is read,
 * then hands over (prompts/07-splash.md).
 */
export function RootNavigator({ launch = true }: RootNavigatorProps) {
  const { status } = useSession();

  const stack =
    status === 'loading' ? null : (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={status === 'signedIn'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Screen name="dev/design-system" />
      </Stack>
    );

  if (!launch) return stack;

  return (
    <LaunchProvider>
      <View className="flex-1 bg-primary">
        {stack}
        <LaunchSplash />
      </View>
    </LaunchProvider>
  );
}
