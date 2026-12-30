import { Stack } from 'expo-router';

/** Account settings screens (Profile, new password), above the tabs. */
export default function SettingsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
