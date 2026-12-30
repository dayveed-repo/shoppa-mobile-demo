import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fontSize } from '@/theme/tokens';

import { matchesQuery, searchAddresses } from '../addresses';
import type { CurrentLocation } from '@/features/address/use-current-location';
import { AddressOption } from './AddressOption';
import { CurrentLocationOption } from './CurrentLocationOption';

const [searchSize, { letterSpacing }] = fontSize['body-sm'];

export type AddressSearchSheetProps = {
  visible: boolean;
  selected: string | null;
  location: CurrentLocation;
  onClose: () => void;
  onChoose: (address: string) => void;
  onAllowLocation: () => void;
  onRetryLocation: () => void;
};

/**
 * Figma "Add new address". The search covers the buyer's location and the 5
 * fixed places only (approved: real address search needs a paid API).
 */
export function AddressSearchSheet({
  visible,
  selected,
  location,
  onClose,
  onChoose,
  onAllowLocation,
  onRetryLocation,
}: AddressSearchSheetProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (visible) setQuery('');
  }, [visible]);

  const search = query.trim();
  const places = searchAddresses(search);
  const showCurrent = !search || (location.status === 'found' && matchesQuery(location.address, search));

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.86} testID="address-search-sheet">
      <View className="flex-1 gap-6">
        <View className="gap-6">
          <Text variant="display-sm" accessibilityRole="header">
            Add new address
          </Text>
          <View className="h-[50px] flex-row items-center gap-2.5 rounded-full bg-grey-25 px-4">
            <Icon name="search" size={16} color="grey-200" />
            <TextInput
              testID="address-search"
              value={query}
              onChangeText={setQuery}
              placeholder="Search street, area or city"
              placeholderTextColor={colors['grey-200']}
              selectionColor={colors.primary}
              accessibilityLabel="Search addresses"
              autoCorrect={false}
              autoFocus
              returnKeyType="search"
              className="font-sans h-full flex-1"
              style={{ fontSize: parseFloat(searchSize), letterSpacing: parseFloat(letterSpacing), color: colors.ink }}
            />
          </View>
        </View>

        {!showCurrent && places.length === 0 ? (
          <EmptyState
            icon="location"
            title="No addresses found"
            message="Try a street, area or city, like Lekki or Ikeja."
            testID="address-search-empty"
          />
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled">
            {showCurrent ? (
              <CurrentLocationOption
                location={location}
                look="plain"
                selected={location.status === 'found' && location.address === selected}
                onChoose={onChoose}
                onAllow={onAllowLocation}
                onRetry={onRetryLocation}
              />
            ) : null}
            {places.map((place) => (
              <AddressOption
                key={place.id}
                kind="place"
                look="plain"
                title={place.address}
                label={place.label}
                selected={place.address === selected}
                onPress={() => onChoose(place.address)}
                testID={`address-result-${place.id}`}
              />
            ))}
          </ScrollView>
        )}
      </View>
    </BottomSheet>
  );
}
