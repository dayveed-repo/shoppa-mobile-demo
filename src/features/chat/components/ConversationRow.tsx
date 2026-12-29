import { View } from 'react-native';

import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { ShopperAvatar } from '@/features/post/components/ShopperAvatar';

import type { ConversationSummary } from '../chat-api';
import { chatListTime } from '../chat-time';

/** "Me: …" for your own last message; "Photo" / "2 photos" when it has no text. */
export function previewOf(lastMessage: ConversationSummary['lastMessage']): string {
  if (!lastMessage) return 'No messages yet';
  const text =
    lastMessage.body?.trim() ||
    (lastMessage.imageCount > 1 ? `${lastMessage.imageCount} photos` : lastMessage.imageCount === 1 ? 'Photo' : '');
  return lastMessage.mine ? `Me: ${text}` : text;
}

/**
 * One chat in the Messages tab (approved mockup "Messages list"): the other
 * person's photo, their short name, the post's category, the last message,
 * its time and a blue dot while the chat has unread messages.
 */
export function ConversationRow({ conversation, onPress }: { conversation: ConversationSummary; onPress: () => void }) {
  const unread = conversation.unreadCount > 0;
  const time = chatListTime(conversation.lastMessageAt);
  const preview = previewOf(conversation.lastMessage);
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${conversation.other.name}, ${conversation.post.category}. ${preview}. ${time}${unread ? '. Unread' : ''}`}
      testID={`chat-row-${conversation.id}`}
    >
      <View className="flex-row items-center gap-3 px-5 py-3">
        <ShopperAvatar name={conversation.other.name} avatarUrl={conversation.other.avatarUrl} />
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-2">
            <Text weight="medium" numberOfLines={1} className="shrink text-ink-strong">
              {conversation.other.name}
            </Text>
            <Text variant="caption" numberOfLines={1} className="flex-1 text-grey-200">
              {conversation.post.category}
            </Text>
          </View>
          <Text
            variant="body-sm"
            numberOfLines={1}
            weight={unread ? 'medium' : undefined}
            className={unread ? 'text-ink' : 'text-grey-200'}
          >
            {preview}
          </Text>
        </View>
        <View className="items-end gap-1.5">
          <Text variant="body-sm" className="text-grey-200">
            {time}
          </Text>
          {unread ? (
            <View testID={`chat-unread-${conversation.id}`} className="h-1.5 w-1.5 rounded-full bg-unread" />
          ) : (
            <View className="h-1.5" />
          )}
        </View>
      </View>
    </PressScale>
  );
}
