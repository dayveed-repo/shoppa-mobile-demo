import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

import type { ChatMessage, MessageImage } from '../chat-api';
import { bubbleTime } from '../chat-time';

const PHOTO_WIDTH = 220;
const PHOTO_MAX_HEIGHT = 280;

/** A photo 220 px wide, its height from the stored size, at most 280 px. */
export function photoSize(image: Pick<MessageImage, 'width' | 'height'>): { width: number; height: number } {
  const ratio = image.width > 0 && image.height > 0 ? image.height / image.width : 1;
  return { width: PHOTO_WIDTH, height: Math.min(PHOTO_MAX_HEIGHT, Math.round(PHOTO_WIDTH * ratio)) };
}

/**
 * One chat message (approved mockup "Chat"): yours on the right in `link`
 * blue, theirs on the left in white, photos above the text, then the time.
 * Under yours: grey double tick when sent, purple once read, a clock while
 * sending (bubble faded), or "Not sent · Tap to retry".
 */
export function MessageBubble({ message, onRetry }: { message: ChatMessage; onRetry?: () => void }) {
  const mine = message.mine;
  const sending = message.status === 'sending';
  const failed = message.status === 'failed';
  const time = bubbleTime(message.createdAt);

  return (
    <View className={cn('gap-1.5 px-5 py-1.5', mine ? 'items-end' : 'items-start')} testID={`message-${message.id}`}>
      <View className={cn('gap-1.5', mine ? 'items-end' : 'items-start', sending && 'opacity-60')}>
        {message.images.map((image) => (
          <Image
            key={image.url}
            source={{ uri: image.url }}
            style={{ ...photoSize(image), borderRadius: 14 }}
            contentFit="cover"
            placeholder={{ blurhash: 'L6Pj0^jE.AyE_3t7t7R**0o#DgR4' }}
            accessibilityRole="image"
            accessibilityLabel={mine ? 'Your photo' : 'Photo'}
            testID={`message-photo-${message.id}`}
          />
        ))}
        {message.body ? (
          <View
            className={cn(
              'max-w-[280px] rounded-xl px-3 py-1.5',
              mine ? 'rounded-br-[4px] bg-link' : 'rounded-bl-[4px] bg-white',
            )}
          >
            <Text className={mine ? 'text-white' : 'text-ink'}>{message.body}</Text>
          </View>
        ) : null}
      </View>

      {failed ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Not sent. Tap to retry"
          hitSlop={8}
          testID={`message-retry-${message.id}`}
          className="flex-row items-center gap-1"
        >
          <Icon name="alert" size={14} color="danger" />
          <Text variant="caption" weight="semibold" className="text-danger">
            Not sent · Tap to retry
          </Text>
        </Pressable>
      ) : (
        <View className="flex-row items-center gap-1">
          <Text variant="caption" className="text-grey-200">
            {time}
          </Text>
          {mine && sending ? (
            <Icon name="clock" size={12} color="grey-200" accessibilityLabel="Sending" testID="tick-sending" />
          ) : mine && message.readAt ? (
            <Icon name="check-double" size={16} color="primary" accessibilityLabel="Read" testID="tick-read" />
          ) : mine ? (
            <Icon name="check-double" size={16} color="grey-200" accessibilityLabel="Sent" testID="tick-sent" />
          ) : null}
        </View>
      )}
    </View>
  );
}
