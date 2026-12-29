import { Stack } from 'expo-router';

import { useSession } from '@/features/auth/session-provider';

/**
 * Screens for signed-out users. Onboarding comes first (prompts/07-splash.md);
 * it opens Sign up and Log in, which both get a back button to it.
 */
export const unstable_settings = { anchor: 'onboarding' };

export default function AuthLayout() {
  const { endedMessage } = useSession();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* When the API ends a session the user has an account, so onboarding and
          sign-up are closed until Log in has shown the message (it clears it on open). */}
      <Stack.Protected guard={!endedMessage}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="signup" />
      </Stack.Protected>
      <Stack.Screen name="login" />
    </Stack>
  );
}
