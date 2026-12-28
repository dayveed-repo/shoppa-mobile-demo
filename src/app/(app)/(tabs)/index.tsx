import { useState } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useMe } from '@/features/auth/use-me';
import { MyPostsLink } from '@/features/post/components/MyPostsLink';
import { PostBackdrop } from '@/features/post/components/PostBackdrop';
import { PostHero } from '@/features/post/components/PostHero';
import { greeting } from '@/features/post/greeting';
import { useStartPost } from '@/features/post/start-post';

/** The Post tab: where a buyer starts a new shopping-list post. */
export default function PostTab() {
  const me = useMe();
  const startPost = useStartPost();
  const [query, setQuery] = useState('');

  const name = me.data?.firstName;
  const hello = name ? `${greeting()}, ${name}` : greeting();

  const getOffers = () => {
    const firstItem = query.trim();
    startPost(firstItem ? { firstItem } : {});
  };

  return (
    <View className="flex-1 bg-primary">
      <SafeAreaView edges={['top']} className="border-b border-primary-muted/35">
        <View className="flex-row items-center justify-between px-5 pb-2.5 pt-2">
          <Text variant="display-sm" className="text-white">
            Shoppa
          </Text>
          <Icon name="bell" color="white" />
        </View>
      </SafeAreaView>

      <View className="flex-1 overflow-hidden">
        <PostBackdrop />
        <KeyboardAwareScrollView
          contentContainerClassName="grow justify-center pb-16"
          keyboardShouldPersistTaps="handled"
          bottomOffset={24}
        >
          <PostHero
            greeting={hello}
            query={query}
            onChangeQuery={setQuery}
            onGetOffers={getOffers}
            onPickCategory={(category) => startPost({ category })}
          />
          <View className="mt-6">
            <MyPostsLink />
          </View>
        </KeyboardAwareScrollView>
      </View>
    </View>
  );
}
