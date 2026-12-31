import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/SelectField';
import { Text } from '@/components/ui/Text';
import { AddAddressSheet } from '@/features/address/components/AddAddressSheet';
import { useCurrentLocation } from '@/features/address/use-current-location';
import { AddressSheet } from '@/features/post/components/AddressSheet';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { usePostDraft } from '@/features/post/post-draft';

type Sheet = 'none' | 'list' | 'add';

export const SAVED_TO_MY_ADDRESSES = 'Saved to My Addresses.';

/**
 * Step 5 of 5 (Figma "Add a delivery address"): the current location or one
 * of the buyer's saved addresses. "Add new address" saves to My Addresses and
 * chooses it; the current location is used for this post only (prompts/10-addresses.md).
 */
export default function AddressStep() {
  const { draft, update } = usePostDraft();
  const [sheet, setSheet] = useState<Sheet>('none');
  const [savedNew, setSavedNew] = useState(false);
  const { location, allow, retry } = useCurrentLocation(sheet === 'list');

  function choose(address: string, isNew = false) {
    update({ address });
    setSavedNew(isNew);
    setSheet('none');
  }

  return (
    <>
      <PostStepScreen
        step={5}
        title="Add a delivery address"
        subtitle="This is where your order will be delivered."
        footer={
          <Button
            label="Continue"
            disabled={!draft.address}
            onPress={() => router.push('/create-post/review')}
            testID="address-continue"
          />
        }
      >
        <View className="gap-1.5">
          <SelectField
            label="Delivery address"
            placeholder="Choose a delivery address"
            value={draft.address}
            icon="location"
            chevron={false}
            lines={2}
            onPress={() => setSheet('list')}
            testID="address-field"
          />
          {savedNew ? (
            <Text variant="caption" className="text-grey-300" testID="address-saved-note">
              {SAVED_TO_MY_ADDRESSES}
            </Text>
          ) : null}
        </View>
      </PostStepScreen>

      <AddressSheet
        visible={sheet === 'list'}
        selected={draft.address}
        location={location}
        onClose={() => setSheet('none')}
        onChoose={(address) => choose(address)}
        onAllowLocation={allow}
        onRetryLocation={retry}
        onAddNew={() => setSheet('add')}
      />
      <AddAddressSheet
        visible={sheet === 'add'}
        onClose={() => setSheet('none')}
        onSaved={(saved) => choose(saved.address, true)}
      />
    </>
  );
}
