import { Image } from 'expo-image';
import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

import { initialsOf } from '../shopper';

/**
 * A shopper's photo as the 48 × 36 oval from the Figma Messages list, or their
 * initials on `primary-soft` when they have none.
 */
export function ShopperAvatar({ name, avatarUrl, testID }: { name: string; avatarUrl: string | null; testID?: string }) {
  return (
    <View
      className="h-9 w-12 items-center justify-center overflow-hidden rounded-full bg-primary-soft"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          testID={testID ? `${testID}-photo` : undefined}
        />
      ) : (
        <Text variant="caption" weight="semibold" className="text-primary">
          {initialsOf(name)}
        </Text>
      )}
    </View>
  );
}
