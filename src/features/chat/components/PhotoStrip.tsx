import { Image } from 'expo-image';
import { Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Text } from '@/components/ui/Text';

import type { PendingPhoto } from '../use-message-photo-upload';

/**
 * Picked photos above the message box (approved mockup "Photos"): 64 px
 * thumbnails with a remove button; a loader while uploading; "Retry" on a
 * failed one.
 */
export function PhotoStrip({
  photos,
  onRetry,
  onRemove,
}: {
  photos: PendingPhoto[];
  onRetry: (key: string) => void;
  onRemove: (key: string) => void;
}) {
  if (photos.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2.5 pt-1.5 pr-2">
      {photos.map((photo, index) => (
        <View key={photo.key} className="h-16 w-16 pr-0" testID={`photo-${index}`}>
          <Image
            source={{ uri: photo.file.uri }}
            style={{ width: 64, height: 64, borderRadius: 12 }}
            contentFit="cover"
            accessibilityIgnoresInvertColors
          />
          {photo.status === 'uploading' ? (
            <View
              className="absolute inset-0 items-center justify-center rounded-md bg-white/60"
              accessibilityRole="progressbar"
              accessibilityLabel="Uploading photo"
              testID={`photo-uploading-${index}`}
            >
              <InlineLoader color="primary" size={5} />
            </View>
          ) : photo.status === 'failed' ? (
            <Pressable
              onPress={() => onRetry(photo.key)}
              accessibilityRole="button"
              accessibilityLabel={`Photo didn't upload. ${photo.error ?? ''} Retry`}
              className="absolute inset-0 items-center justify-center gap-0.5 rounded-md bg-danger-soft/90"
              testID={`photo-retry-${index}`}
            >
              <Icon name="refresh" size={16} color="danger" />
              <Text variant="caption" weight="semibold" className="text-danger">
                Retry
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => onRemove(photo.key)}
            accessibilityRole="button"
            accessibilityLabel="Remove photo"
            hitSlop={8}
            className="absolute -right-1.5 -top-1.5 h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-ink"
            testID={`photo-remove-${index}`}
          >
            <Icon name="close" size={10} color="white" />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
