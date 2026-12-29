import { Tabs } from 'expo-router/js-tabs';

import { MainTabBar } from '@/components/ui/TabBar';
import { useHasUnreadChats } from '@/features/chat/use-unread-chats';

/** The four main tabs from Figma. Post is first and opens by default. Messages gets a dot while a chat is unread. */
export default function TabsLayout() {
  const unread = useHasUnreadChats();
  return (
    <Tabs
      tabBar={(props) => <MainTabBar {...props} dots={{ messages: unread }} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Post' }} />
      <Tabs.Screen name="shop" options={{ title: 'Shop' }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages' }} />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
    </Tabs>
  );
}
