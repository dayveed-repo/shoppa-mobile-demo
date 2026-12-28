import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { DashedButton } from '@/components/ui/DashedButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { AddItemSheet } from '@/features/post/components/AddItemSheet';
import { ItemRow } from '@/features/post/components/ItemRow';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { newItem, usePostDraft } from '@/features/post/post-draft';
import { ITEMS_MAX, postMessages } from '@/features/post/rules';
import { useItemPhotoUpload } from '@/features/post/use-item-photo-upload';

/** Step 2 of 5 (Figma "Add items"). Photos upload as soon as their item is added. */
export default function ItemsStep() {
  const { draft, addItem, removeItem } = usePostDraft();
  const uploadPhoto = useItemPhotoUpload();
  const [sheetOpen, setSheetOpen] = useState(false);

  const { items } = draft;
  const full = items.length >= ITEMS_MAX;
  const uploading = items.some((item) => item.upload === 'uploading');
  const failed = items.some((item) => item.upload === 'failed');

  return (
    <>
      <PostStepScreen
        step={2}
        title="Add items"
        subtitle="Add items to your list."
        footer={
          <Button
            label="Continue"
            loading={uploading}
            loadingLabel="Uploading photos…"
            disabled={items.length === 0 || failed}
            error={failed ? postMessages.photosPending : null}
            onPress={() => router.push('/create-post/note')}
            testID="items-continue"
          />
        }
      >
        <View className="gap-6">
          <View className="gap-1.5">
            <DashedButton
              label="Add new item"
              icon="plus-circle-filled"
              disabled={full}
              onPress={() => setSheetOpen(true)}
              testID="add-new-item"
            />
            {full ? (
              <Text variant="caption" className="text-grey-300">
                {postMessages.itemsFull}
              </Text>
            ) : null}
          </View>

          {items.length === 0 ? (
            <EmptyState
              icon="bag"
              title="Your list is empty"
              message="Add the things you want a shopper to buy for you."
              testID="items-empty"
            />
          ) : (
            <View className="gap-3.5">
              <Text variant="body-sm" weight="medium" className="text-grey-150">
                {`Items (${items.length})`}
              </Text>
              {items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onRemove={() => removeItem(item.id)}
                  onRetry={() => item.photo && uploadPhoto(item.id, item.photo)}
                />
              ))}
            </View>
          )}
        </View>
      </PostStepScreen>

      <AddItemSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onAdd={({ name, photo }) => {
          const item = newItem(name, photo);
          addItem(item);
          setSheetOpen(false);
          if (photo) uploadPhoto(item.id, photo);
        }}
      />
    </>
  );
}
