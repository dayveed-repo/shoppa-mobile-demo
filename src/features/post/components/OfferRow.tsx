import { View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

import { formatPostDate } from '../format-date';
import { formatMoney } from '../money';
import type { OfferSummary } from '../post-api';

import { OFFER_STATUS_LABEL, OfferStatusTag } from './OfferStatusTag';
import { ShopperAvatar } from './ShopperAvatar';

/**
 * One offer on a post (approved mockup "Offers on a post"): the shopper's photo
 * or initials, short name and full date, the price, and a message bubble.
 * Once the buyer has paid an offer, each row shows its status (In progress,
 * Declined, Completed) beside the date.
 * Rows sit in one white card; `first` and `last` round its corners.
 */
export function OfferRow({
  offer,
  onMessage,
  first = false,
  last = false,
}: {
  offer: OfferSummary;
  onMessage: () => void;
  first?: boolean;
  last?: boolean;
}) {
  const price = formatMoney(offer.priceAmount, offer.currency);
  const date = formatPostDate(offer.createdAt);
  return (
    <View
      className={cn(
        'mx-5 flex-row items-center gap-3 bg-white px-4 py-3.5',
        first && 'rounded-t-2xl',
        last ? 'rounded-b-2xl' : 'border-b border-grey-25',
      )}
      testID={`offer-row-${offer.id}`}
    >
      <View
        className="flex-1 flex-row items-center gap-3"
        accessible
        accessibilityLabel={`${offer.shopper.name} offered ${price}, ${date}${
          offer.status === 'PENDING' ? '' : `, ${OFFER_STATUS_LABEL[offer.status].toLowerCase()}`
        }`}
      >
        <ShopperAvatar name={offer.shopper.name} avatarUrl={offer.shopper.avatarUrl} testID={`offer-avatar-${offer.id}`} />
        <View className="flex-1 gap-0.5">
          <Text weight="semibold" numberOfLines={1}>
            {offer.shopper.name}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text variant="caption" className="text-grey-200">
              {date}
            </Text>
            <OfferStatusTag status={offer.status} />
          </View>
        </View>
        <Text weight="semibold">{price}</Text>
      </View>
      <PressScale
        onPress={onMessage}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Chat with ${offer.shopper.name}`}
        testID={`offer-message-${offer.id}`}
      >
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-soft">
          <Icon name="message" size={20} color="primary" />
        </View>
      </PressScale>
    </View>
  );
}
