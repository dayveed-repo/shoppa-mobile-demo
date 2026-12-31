import { View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';

export type SavedAddressCardProps = {
  address: string;
  onRemove: () => void;
  testID?: string;
};

/** One saved address on My Addresses (approved mockup "My Addresses"): pin, text, red bin. */
export function SavedAddressCard({ address, onRemove, testID }: SavedAddressCardProps) {
  return (
    <View testID={testID} className="flex-row items-center gap-3.5 rounded-lg bg-grey-25 py-3.5 pl-4 pr-3.5">
      <View className="h-[38px] w-[38px] items-center justify-center rounded-full bg-grey-50">
        <Icon name="location-filled" size={22} color="grey-200" />
      </View>
      <Text variant="body-sm" weight="medium" className="flex-1">
        {address}
      </Text>
      <PressScale
        onPress={onRemove}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${address}`}
        testID={testID ? `${testID}-remove` : undefined}
      >
        <View className="h-9 w-9 items-center justify-center rounded-full bg-white">
          <Icon name="trash" size={20} color="danger" />
        </View>
      </PressScale>
    </View>
  );
}
