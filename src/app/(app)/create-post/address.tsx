import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/SelectField';
import { AddressSearchSheet } from '@/features/post/components/AddressSearchSheet';
import { AddressSheet } from '@/features/post/components/AddressSheet';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { usePostDraft } from '@/features/post/post-draft';
import { useCurrentLocation } from '@/features/address/use-current-location';

type Sheet = 'none' | 'list' | 'search';

/** Step 5 of 5 (Figma "Add a delivery address"). */
export default function AddressStep() {
  const { draft, update } = usePostDraft();
  const [sheet, setSheet] = useState<Sheet>('none');
  const { location, allow, retry } = useCurrentLocation(sheet !== 'none');

  function choose(address: string) {
    update({ address });
    setSheet('none');
  }

  const shared = {
    selected: draft.address,
    location,
    onClose: () => setSheet('none'),
    onChoose: choose,
    onAllowLocation: allow,
    onRetryLocation: retry,
  };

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
      </PostStepScreen>

      <AddressSheet visible={sheet === 'list'} {...shared} onAddNew={() => setSheet('search')} />
      <AddressSearchSheet visible={sheet === 'search'} {...shared} />
    </>
  );
}
