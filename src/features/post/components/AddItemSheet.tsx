import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { DashedButton } from '@/components/ui/DashedButton';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { pickImage, type ImageFile } from '@/lib/pick-image';

import { ITEM_NAME_MAX } from '../rules';

export type AddItemSheetProps = {
  visible: boolean;
  onClose: () => void;
  onAdd: (item: { name: string; photo: ImageFile | null }) => void;
};

/** Figma "Add Item": item name, optional photo, Add item. */
export function AddItemSheet({ visible, onClose, onAdd }: AddItemSheetProps) {
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<ImageFile | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Each opening starts empty.
  useEffect(() => {
    if (visible) {
      setName('');
      setPhoto(null);
      setPhotoError(null);
    }
  }, [visible]);

  async function choosePhoto() {
    const picked = await pickImage();
    if (!picked) return;
    if ('error' in picked) {
      setPhotoError(picked.error);
      return;
    }
    setPhoto(picked.image);
    setPhotoError(null);
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.8} testID="add-item-sheet">
      <View className="gap-6">
        <Text variant="display-sm" accessibilityRole="header">
          Add item
        </Text>
        <TextField
          label="Item name"
          placeholder="e.g. Tomatoes"
          value={name}
          onChangeText={setName}
          maxLength={ITEM_NAME_MAX}
          autoCapitalize="sentences"
          returnKeyType="done"
          testID="item-name"
        />
        <View className="gap-1.5">
          <DashedButton
            label={photo ? 'Change item image' : 'Add item image'}
            suffix={photo ? undefined : '(optional)'}
            icon="image"
            iconColor="grey-200"
            leading={
              photo ? (
                <Image
                  testID="item-photo-preview"
                  source={{ uri: photo.uri }}
                  contentFit="cover"
                  style={{ width: 24, height: 24, borderRadius: 4 }}
                />
              ) : undefined
            }
            onPress={choosePhoto}
            testID="item-photo"
          />
          {photoError ? (
            <Text variant="caption" className="text-danger" accessibilityLiveRegion="polite">
              {photoError}
            </Text>
          ) : null}
        </View>
        <View className="pt-12">
          <Button
            label="Add item"
            disabled={!name.trim()}
            onPress={() => onAdd({ name: name.trim(), photo })}
            testID="add-item"
          />
        </View>
      </View>
    </BottomSheet>
  );
}
