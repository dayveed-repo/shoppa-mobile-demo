import { Stack } from 'expo-router';

/** My posts and post details, above the tabs. No anchor: a post opened after posting goes Back to the Post tab. */
export default function MyPostsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
