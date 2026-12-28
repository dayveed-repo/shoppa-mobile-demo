import { Stack } from 'expo-router';

import { useSession } from '@/features/auth/session-provider';

/** Screens for signed-out users. Sign-up step 1 comes first (no splash yet). */
export const unstable_settings = { anchor: 'signup' };

export default function AuthLayout() {
  const { endedMessage } = useSession();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* When the API ends a session the user has an account, so sign-up is
          closed until Log in has shown the message (it clears it on open). */}
      <Stack.Protected guard={!endedMessage}>
        <Stack.Screen name="signup" />
      </Stack.Protected>
      <Stack.Screen name="login" />
    </Stack>
  );
}
