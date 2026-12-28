import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BackHandler, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { SuccessBackdrop } from '@/features/post/components/SuccessBackdrop';

const NEXT_STEPS = ['Shoppers will make offers', 'Accept an offer', 'Fund your escrow wallet and get your items'];

/** Leave the flow for the Post tab. */
function goToPostTab() {
  router.dismissTo('/');
}

/** Leave the flow and open the new post, so Back from it lands on the Post tab. */
function goToPost(id: string | undefined) {
  goToPostTab();
  if (id) router.push(`/my-posts/${id}`);
}

/** Figma "Post Successful". */
export default function PostSuccess() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // Android back leaves the flow instead of returning to a sent post.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goToPostTab();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <View className="flex-1 bg-primary" testID="post-success">
      <Stack.Screen options={{ gestureEnabled: false }} />
      <StatusBar style="light" />
      <SuccessBackdrop width={width} />

      <View className="flex-1 items-center gap-5 px-5 pt-7">
        <View className="items-center gap-1.5">
          <Text variant="display" className="text-center text-white" accessibilityRole="header">
            Posted successfully!
          </Text>
          <Text variant="body-sm" className="max-w-[260px] text-center text-white">
            Your shopping list has been posted. Here’s what’s next:
          </Text>
        </View>
        <View className="max-w-[260px] gap-4">
          {NEXT_STEPS.map((step, index) => (
            <View key={step} className="flex-row items-center gap-2">
              <View className="h-5 w-5 items-center justify-center rounded-full bg-white">
                <Text variant="caption" weight="semibold" className="text-primary">
                  {String(index + 1)}
                </Text>
              </View>
              {/* `shrink`, not `flex-1`: in this centred column the list is as wide
                  as its longest line, and flex-1 would start each line at zero width. */}
              <Text variant="body-sm" className="shrink text-white">
                {step}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="px-5 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button label="Go to my post" variant="white" onPress={() => goToPost(id)} testID="go-to-post" />
      </View>
    </View>
  );
}
