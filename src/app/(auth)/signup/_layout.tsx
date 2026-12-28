import { Stack } from 'expo-router';

import { SignupDraftProvider } from '@/features/auth/signup-draft';

export const unstable_settings = { anchor: 'phone' };

/** Sign-up steps. The draft lives here, so leaving sign-up clears it. */
export default function SignupLayout() {
  return (
    <SignupDraftProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="phone" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="goal" />
      </Stack>
    </SignupDraftProvider>
  );
}
