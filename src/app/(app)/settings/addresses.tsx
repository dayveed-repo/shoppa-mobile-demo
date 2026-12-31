import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import type { SavedAddress } from '@/features/address/address-api';
import { AddAddressSheet } from '@/features/address/components/AddAddressSheet';
import { RemoveAddressSheet } from '@/features/address/components/RemoveAddressSheet';
import { SavedAddressCard } from '@/features/address/components/SavedAddressCard';
import { useAddresses } from '@/features/address/use-addresses';
import { getErrorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

export const ADDRESS_SAVED = 'Address saved';
export const ADDRESS_REMOVED = 'Address removed';

/**
 * My Addresses (approved mockup, prompts/10-addresses.md): the user's saved
 * delivery addresses, 20 at a time as they scroll, each with a remove
 * button; "Add new address" stays at the bottom.
 */
export default function MyAddresses() {
  const query = useAddresses();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<SavedAddress | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await query.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [query]);

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetchingNextPage && !query.isFetchNextPageError) void query.fetchNextPage();
  };

  let body;
  if (query.isPending) {
    body = <BrandLoader message="Loading your addresses…" slowMessage="Still loading your addresses…" />;
  } else if (query.isError && !query.data) {
    body = (
      <ErrorState
        title="We couldn’t load your addresses"
        message={getErrorMessage(query.error)}
        onRetry={() => query.refetch()}
      />
    );
  } else {
    body = (
      <FlatList<SavedAddress>
        data={query.addresses}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SavedAddressCard
            address={item.address}
            onRemove={() => setRemoving(item)}
            testID={`saved-address-${item.id}`}
          />
        )}
        ItemSeparatorComponent={() => <View className="h-3.5" />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        contentContainerClassName="grow px-5 pb-6"
        ListEmptyComponent={
          <EmptyState icon="location" title="No saved addresses" message="Add one to use it when you post." />
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <View className="items-center py-5" testID="loading-more">
              <InlineLoader color="primary" />
            </View>
          ) : query.isFetchNextPageError ? (
            <View className="flex-row items-center justify-center gap-3 py-5" testID="load-more-failed">
              <Text variant="body-sm" className="text-grey-300">
                Couldn’t load more.
              </Text>
              <Pill label="Retry" variant="outline" onPress={() => query.fetchNextPage()} />
            </View>
          ) : undefined
        }
        testID="addresses-list"
      />
    );
  }

  return (
    <View className="flex-1 bg-white">
      <SafeAreaView edges={['top']} className="gap-[18px] px-5 pb-6 pt-2">
        <IconButton icon="chevron-left" accessibilityLabel="Back" onPress={() => router.back()} testID="back" />
        <View className="gap-2">
          <Text variant="display" accessibilityRole="header">
            My Addresses
          </Text>
          <Text variant="body-sm" className="text-grey-300">
            Save places you get deliveries to. They show up when you post.
          </Text>
        </View>
      </SafeAreaView>
      <View className="flex-1">{body}</View>
      <SafeAreaView edges={['bottom']} className="px-5 pb-4 pt-2">
        <Button label="Add new address" onPress={() => setAdding(true)} testID="addresses-add" />
      </SafeAreaView>

      <AddAddressSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onSaved={() => {
          setAdding(false);
          toast.show(ADDRESS_SAVED, 'info');
        }}
      />
      <RemoveAddressSheet
        address={removing}
        onClose={() => setRemoving(null)}
        onRemoved={() => {
          setRemoving(null);
          toast.show(ADDRESS_REMOVED, 'info');
        }}
      />
      <Toast message={toast.toast.message} tone={toast.toast.tone} testID="addresses-toast" />
    </View>
  );
}
