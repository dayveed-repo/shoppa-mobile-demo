import { Stack } from 'expo-router';

/** Chats, above the tabs (like My posts): opened from the Messages tab or an offer. */
export default function ChatsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
