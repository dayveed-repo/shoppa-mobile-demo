import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';
import { pickImages } from '@/lib/pick-image';
import { colors, fontSize } from '@/theme/tokens';

import type { MessageImage } from '../chat-api';
import { MAX_MESSAGE_PHOTOS, useMessagePhotos } from '../use-message-photo-upload';

import { PhotoStrip } from './PhotoStrip';

// Text input styles are a style, not classes (like TextField): body-sm from the tokens.
const [inputSize, { letterSpacing }] = fontSize['body-sm'];
const inputStyle = {
  fontSize: parseFloat(inputSize),
  letterSpacing: parseFloat(letterSpacing),
  color: colors.ink,
  // Grows to 4 lines (22 px each), then scrolls.
  maxHeight: 88,
};

/** The backend's limit for a message's text. */
export const MAX_MESSAGE_LENGTH = 1000;

/**
 * The message box (Figma "Messages", approved mockup "Photos"): picked photos
 * above a grey box "Message to Adamu", then the photo button and Send. Send
 * is off while there's nothing to send, a photo is uploading, or one failed;
 * the typed text goes with the photos as their caption.
 */
export function Composer({
  recipient,
  onSend,
  onError,
}: {
  /** The other person's first name, for the placeholder. */
  recipient: string;
  onSend: (message: { body: string; images: MessageImage[] }) => void;
  /** A photo the picker refused (type or size). */
  onError: (message: string) => void;
}) {
  const [text, setText] = useState('');
  const photos = useMessagePhotos();
  const uploading = photos.photos.some((p) => p.status === 'uploading');
  const failed = photos.photos.some((p) => p.status === 'failed');
  const ready = photos.photos.filter((p) => p.status === 'done' && p.image).map((p) => p.image!);
  const canSend = (text.trim().length > 0 || ready.length > 0) && !uploading && !failed;
  const room = MAX_MESSAGE_PHOTOS - photos.photos.length;

  const addPhotos = async () => {
    const picked = await pickImages(room);
    if (!picked) return;
    if (picked.images.length) photos.add(picked.images);
    if (picked.error) onError(picked.error);
  };

  const send = () => {
    if (!canSend) return;
    onSend({ body: text, images: ready });
    setText('');
    photos.clear();
  };

  return (
    <SafeAreaView edges={['bottom']} className="gap-3.5 bg-white px-5 pb-2 pt-[11px]">
      <PhotoStrip photos={photos.photos} onRetry={photos.retry} onRemove={photos.remove} />
      <View className="min-h-[50px] justify-center rounded-lg bg-grey-25 px-4 py-2">
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={`Message to ${recipient}`}
          placeholderTextColor={colors['grey-200']}
          multiline
          maxLength={MAX_MESSAGE_LENGTH}
          style={inputStyle}
          selectionColor={colors.primary}
          className="font-sans-medium"
          accessibilityLabel={`Message to ${recipient}`}
          testID="message-input"
        />
      </View>
      <View className="flex-row items-center justify-between">
        <PressScale
          onPress={addPhotos}
          disabled={room <= 0}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Add photos"
          accessibilityState={{ disabled: room <= 0 }}
          testID="add-photos"
        >
          <View className={cn(room <= 0 && 'opacity-40')}>
            <Icon name="image" size={24} color="primary" />
          </View>
        </PressScale>
        <PressScale
          onPress={send}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{ disabled: !canSend }}
          testID="send"
        >
          <View
            className={cn(
              'h-[42px] w-[116px] items-center justify-center rounded-full',
              canSend ? 'bg-primary' : 'bg-primary-faint',
            )}
          >
            <Text variant="body-sm" weight="semibold" className="text-white">
              Send
            </Text>
          </View>
        </PressScale>
      </View>
    </SafeAreaView>
  );
}
