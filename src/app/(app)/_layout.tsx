import { Stack } from 'expo-router';

import { useSession } from '@/features/auth/session-provider';

/**
 * Screens for signed-in users. Right after sign-up only Welcome is open;
 * leaving it (finishWelcome) swaps it for the main tabs, so Back never
 * returns to it.
 */
export default function AppLayout() {
  const { isNewAccount } = useSession();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!isNewAccount}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="create-post" />
        <Stack.Screen name="my-posts" />
      </Stack.Protected>
      <Stack.Protected guard={isNewAccount}>
        <Stack.Screen name="welcome" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}
