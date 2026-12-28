import { Stack } from 'expo-router';

/** Screens for signed-out users. Sign-up step 1 comes first (no splash yet). */
export const unstable_settings = { anchor: 'signup' };

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="signup" />
      <Stack.Screen name="login" />
    </Stack>
  );
}
