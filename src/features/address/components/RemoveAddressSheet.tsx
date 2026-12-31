import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';

import type { SavedAddress } from '../address-api';
import { useRemoveAddress } from '../use-addresses';

export type RemoveAddressSheetProps = {
  /** The address to remove; null closes the sheet. */
  address: SavedAddress | null;
  onClose: () => void;
  onRemoved: () => void;
};

/** "Remove this address?" (approved mockup): red outlined Remove with the loader, and Cancel. */
export function RemoveAddressSheet({ address, onClose, onRemoved }: RemoveAddressSheetProps) {
  const remove = useRemoveAddress();
  const [error, setError] = useState<string | null>(null);
  // Keep the text while the sheet slides away after `address` goes null.
  const [shown, setShown] = useState(address);
  useEffect(() => {
    if (address) {
      setShown(address);
      setError(null);
    }
  }, [address]);

  async function onRemove() {
    if (!shown) return;
    setError(null);
    try {
      await remove.mutateAsync(shown.id);
      onRemoved();
    } catch (caught) {
      // Already gone (removed on another phone): that's what was wanted.
      if (caught instanceof ApiError && caught.status === 404) onRemoved();
      else setError(getErrorMessage(caught));
    }
  }

  return (
    <BottomSheet visible={address !== null} onClose={onClose} heightRatio={0.52} testID="remove-address-sheet">
      <View className="flex-1 gap-6">
        <Text variant="display-sm" accessibilityRole="header" className="pr-11">
          Remove this address?
        </Text>
        <View className="flex-row items-center gap-3 rounded-lg bg-grey-25 px-4 py-3.5">
          <Icon name="location-filled" size={20} color="grey-200" />
          <Text variant="body-sm" weight="medium" className="flex-1" testID="remove-address-text">
            {shown?.address ?? ''}
          </Text>
        </View>
        <Text variant="body-sm" className="text-grey-300">
          Posts you’ve already made keep their address.
        </Text>
        <View className="gap-3">
          <Button
            label="Remove"
            loadingLabel="Removing…"
            variant="danger-outline"
            onPress={onRemove}
            error={error}
            testID="remove-address-confirm"
          />
          <Button
            label="Cancel"
            variant="soft"
            onPress={onClose}
            disabled={remove.isPending}
            testID="remove-address-cancel"
          />
        </View>
      </View>
    </BottomSheet>
  );
}
