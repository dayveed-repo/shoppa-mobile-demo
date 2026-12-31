import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import type { SavedAddress } from '@/features/address/address-api';
import { useAddresses } from '@/features/address/use-addresses';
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

/**
 * Figma "Delivery address", with the buyer's own addresses (approved mockup,
 * prompts/10-addresses.md): current location first, then the saved addresses
 * 20 at a time as they scroll, then "Add new address".
 */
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
  const query = useAddresses({ enabled: visible });

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetchingNextPage && !query.isFetchNextPageError) void query.fetchNextPage();
  };

  let empty;
  if (query.isPending) {
    empty = (
      <View className="items-center py-8" testID="saved-addresses-loading">
        <InlineLoader color="primary" />
      </View>
    );
  } else if (query.isError) {
    empty = (
      <View className="items-center gap-3 py-6" testID="saved-addresses-error">
        <Text variant="body-sm" className="text-center text-grey-300">
          We couldn’t load your addresses.
        </Text>
        <Pill label="Retry" variant="outline" onPress={() => query.refetch()} />
      </View>
    );
  } else {
    empty = (
      <Text variant="body-sm" className="mt-2 text-center text-grey-300" testID="saved-addresses-empty">
        No saved addresses yet. Add one and it’s kept in My Addresses for next time.
      </Text>
    );
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.8} testID="address-sheet">
      <View className="flex-1 gap-6" style={{ paddingBottom: insets.bottom + 12 }}>
        <Text variant="display-sm" accessibilityRole="header">
          Delivery address
        </Text>
        <FlatList<SavedAddress>
          className="flex-1"
          data={query.addresses}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <CurrentLocationOption
              location={location}
              look="card"
              selected={location.status === 'found' && location.address === selected}
              onChoose={onChoose}
              onAllow={onAllowLocation}
              onRetry={onRetryLocation}
            />
          }
          ListHeaderComponentStyle={{ marginBottom: 14 }}
          renderItem={({ item }) => (
            <AddressOption
              kind="place"
              look="card"
              title={item.address}
              label="SAVED ADDRESS"
              selected={item.address === selected}
              onPress={() => onChoose(item.address)}
              testID={`address-saved-${item.id}`}
            />
          )}
          ItemSeparatorComponent={() => <View className="h-3.5" />}
          ListEmptyComponent={empty}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <View className="items-center py-4" testID="saved-addresses-more">
                <InlineLoader color="primary" />
              </View>
            ) : query.isFetchNextPageError ? (
              <View className="flex-row items-center justify-center gap-3 py-4">
                <Text variant="body-sm" className="text-grey-300">
                  Couldn’t load more.
                </Text>
                <Pill label="Retry" variant="outline" onPress={() => query.fetchNextPage()} />
              </View>
            ) : undefined
          }
          testID="saved-addresses-list"
        />
        <Button label="Add new address" onPress={onAddNew} testID="address-add-new" />
      </View>
    </BottomSheet>
  );
}
