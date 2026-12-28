import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Text } from '@/components/ui/Text';

import { useMyPosts } from '../use-my-posts';

/**
 * "You have 6 posts. See your posts" under the Post tab's chips (mockup A1).
 * Shares the All list's cache, so My posts opens straight away. Hidden while
 * loading, on error and with no posts.
 */
export function MyPostsLink() {
  const { data, total } = useMyPosts('ALL');
  if (!data || total === 0) return null;
  const count = `You have ${total} ${total === 1 ? 'post' : 'posts'}.`;
  return (
    <Pressable
      onPress={() => router.push('/my-posts')}
      accessibilityRole="link"
      accessibilityLabel={`${count} See your posts`}
      testID="my-posts-link"
      className="px-5"
    >
      <Text variant="body-sm" className="text-white">
        {`${count} `}
        <Text variant="body-sm" weight="semibold" className="text-white underline">
          See your posts
        </Text>
      </Text>
    </Pressable>
  );
}
