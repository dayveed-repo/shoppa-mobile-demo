import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

import { FIXED_ADDRESSES } from '../addresses';
import type { CurrentLocation } from '@/features/address/use-current-location';
import { AddressOption } from './AddressOption';
import { CurrentLocationOption } from './CurrentLocationOption';

export type AddressSheetProps = {
  visible: boolean;
  selected: string | null;
  location: CurrentLocation;
  onClose: () => void;
  onChoose: (address: string) => void;
  onAllowLocation: () => void;
  onRetryLocation: () => void;
  onAddNew: () => void;
};

/** Figma "Delivery address": current location first, then the 5 fixed places, then "Add new address". */
export function AddressSheet({
  visible,
  selected,
  location,
  onClose,
  onChoose,
  onAllowLocation,
  onRetryLocation,
  onAddNew,
}: AddressSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.8} testID="address-sheet">
      <View className="flex-1 gap-6" style={{ paddingBottom: insets.bottom + 12 }}>
        <Text variant="display-sm" accessibilityRole="header">
          Delivery address
        </Text>
        <ScrollView className="flex-1" contentContainerClassName="gap-3.5">
          <CurrentLocationOption
            location={location}
            look="card"
            selected={location.status === 'found' && location.address === selected}
            onChoose={onChoose}
            onAllow={onAllowLocation}
            onRetry={onRetryLocation}
          />
          {FIXED_ADDRESSES.map((place) => (
            <AddressOption
              key={place.id}
              kind="place"
              look="card"
              title={place.address}
              label={place.label.toUpperCase()}
              selected={place.address === selected}
              onPress={() => onChoose(place.address)}
              testID={`address-${place.id}`}
            />
          ))}
        </ScrollView>
        <Button label="Add new address" onPress={onAddNew} testID="address-add-new" />
      </View>
    </BottomSheet>
  );
}
