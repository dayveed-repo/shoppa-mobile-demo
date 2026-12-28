import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

import type { DraftItem } from '../post-draft';

export type ItemRowProps = {
  item: DraftItem;
  /** Leave out on the review screen: no remove button there. */
  onRemove?: () => void;
  onRetry?: () => void;
};

/**
 * One item on the list (Figma "Add items"): 40 × 32 photo or placeholder, the
 * name, and a remove button (mockup "Items: remove an item"). While the photo
 * uploads the thumbnail shows a loader; a failed upload shows Retry.
 */
export function ItemRow({ item, onRemove, onRetry }: ItemRowProps) {
  const failed = item.upload === 'failed';

  return (
    <View testID={`item-row-${item.name}`} className="flex-row items-center gap-3.5">
      <View
        className={cn(
          'h-8 w-10 items-center justify-center overflow-hidden rounded-sm bg-grey-25',
          failed && 'border border-danger',
        )}
      >
        {item.photo ? (
          <Image source={{ uri: item.photo.uri }} contentFit="cover" style={{ width: '100%', height: '100%' }} />
        ) : (
          <View className="h-2.5 w-2.5 rounded-full bg-grey-50" />
        )}
        {item.upload === 'uploading' ? (
          <View
            testID={`item-uploading-${item.name}`}
            className="absolute inset-0 items-center justify-center bg-white/70"
          >
            <InlineLoader color="primary" size={4} testID={`item-loader-${item.name}`} />
          </View>
        ) : null}
      </View>

      <View className="flex-1 gap-0.5">
        <Text weight="medium" numberOfLines={1}>
          {item.name}
        </Text>
        {failed && onRetry ? (
          <View className="flex-row items-center gap-1.5">
            <Text variant="caption" className="shrink text-danger" numberOfLines={1}>
              {item.uploadError ?? 'Photo didn’t upload.'}
            </Text>
            <Pressable
              onPress={onRetry}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Retry photo for ${item.name}`}
              testID={`item-retry-${item.name}`}
            >
              <Text variant="caption" weight="semibold" className="text-primary">
                Retry
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {onRemove ? (
        <PressScale
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${item.name}`}
          testID={`item-remove-${item.name}`}
        >
          <View className="h-7 w-7 items-center justify-center rounded-full bg-grey-25">
            <Icon name="close" size={14} color="grey-300" />
          </View>
        </PressScale>
      ) : null}
    </View>
  );
}
