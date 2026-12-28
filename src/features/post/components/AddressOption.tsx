import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

export type AddressOptionProps = {
  /** `current`: purple arrow (the buyer's location). `place`: grey pin. */
  kind: 'current' | 'place';
  title: string;
  /** Shown as given (the sheets pass "CURRENT LOCATION" or a place name in capitals on cards). */
  label: string;
  /** `primary` for the buyer's own location, `muted` for places and notes. */
  labelTone?: 'primary' | 'muted';
  /** `card`: grey 77 px card (Figma "Delivery address"). `plain`: search result row (Figma "Add new address"). */
  look: 'card' | 'plain';
  selected?: boolean;
  /** Shows a loader instead of the icon and blocks taps (finding the location). */
  busy?: boolean;
  onPress: () => void;
  testID?: string;
};

/** One address choice in the address sheets. */
export function AddressOption({
  kind,
  title,
  label,
  labelTone = 'muted',
  look,
  selected = false,
  busy = false,
  onPress,
  testID,
}: AddressOptionProps) {
  const card = look === 'card';
  const current = kind === 'current';

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${label}`}
      accessibilityState={{ selected, disabled: busy, busy }}
      className={cn(
        'flex-row items-center gap-3.5',
        card ? 'rounded-lg border-2 bg-grey-25 px-4 py-4' : 'py-3',
        card && (selected ? 'border-primary' : 'border-grey-25'),
      )}
    >
      <View
        className={cn('h-[38px] w-[38px] items-center justify-center rounded-full', card ? 'bg-grey-50' : 'bg-grey-25')}
      >
        {busy ? (
          <InlineLoader color="primary" size={4} />
        ) : (
          <Icon
            name={current ? 'navigation' : 'location-filled'}
            size={current ? 20 : 22}
            color={current ? 'primary' : 'grey-200'}
          />
        )}
      </View>
      <View className="flex-1 gap-0.5">
        <Text variant="body-sm" weight="medium" numberOfLines={card ? 1 : 2}>
          {title}
        </Text>
        <Text
          variant={card ? 'caption' : 'body-sm'}
          weight={card && labelTone === 'primary' ? 'semibold' : 'medium'}
          numberOfLines={2}
          className={labelTone === 'primary' ? 'text-primary' : 'text-grey-200'}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
