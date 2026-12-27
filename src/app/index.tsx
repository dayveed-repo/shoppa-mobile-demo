import { Link } from 'expo-router';
import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

// Placeholder until the first feature screen replaces it.
export default function Index() {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-white px-5">
      <Text variant="display">Shoppa</Text>
      <Text variant="body-sm" className="text-center text-grey-300">
        Post a list. Get it shopped.
      </Text>
      {__DEV__ ? (
        <Link href="/dev/design-system" className="mt-4">
          <Text variant="body-sm" weight="semibold" className="text-primary">
            Open design system preview
          </Text>
        </Link>
      ) : null}
    </View>
  );
}
