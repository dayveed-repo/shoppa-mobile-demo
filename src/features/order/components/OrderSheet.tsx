import { ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { ChatRole } from '@/features/chat/chat-api';
import { formatMoney } from '@/features/post/money';

import type { Order } from '../order-api';
import { paidTag, paymentStatusLine, unpaidPayments } from '../payment-plan';

import { PaymentRow } from './PaymentRow';

export type OrderSheetProps = {
  visible: boolean;
  order: Order;
  role: ChatRole;
  category: string;
  /** The other person's short name ("Adamu G."). */
  otherName: string;
  onClose: () => void;
  onMakePayment: () => void;
  onConfirm: () => void;
};

const firstNameOf = (name: string) => name.split(/\s+/)[0] || name;

/** What the order sheet says under the schedule, for whoever is looking. */
export function orderNote(order: Order, role: ChatRole, otherName: string): string {
  const price = formatMoney(order.priceAmount, order.currency);
  const other = firstNameOf(otherName);
  if (order.status === 'COMPLETED') {
    return role === 'BUYER'
      ? `Delivery confirmed. ${other} was paid the full ${price}.`
      : `You were paid the full ${price}. It’s in your wallet.`;
  }
  if (role === 'SHOPPER') return `You’ll be paid the full ${price} when the buyer confirms delivery.`;
  return unpaidPayments(order).length
    ? `Pay the rest before you confirm delivery. ${other} gets the full ${price} when you do.`
    : `When your items arrive, confirm delivery. ${other} then gets the full ${price}.`;
}

/**
 * "Your order" (approved mockup "Order details"): the schedule, what Shoppa
 * holds, and for the buyer "Make a payment" and "Pay the rest and confirm".
 * The shopper sees the same, read-only.
 */
export function OrderSheet({
  visible,
  order,
  role,
  category,
  otherName,
  onClose,
  onMakePayment,
  onConfirm,
}: OrderSheetProps) {
  const buyerActs = role === 'BUYER' && order.status === 'ACTIVE';
  const left = unpaidPayments(order).length;

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={buyerActs ? 0.8 : 0.66} testID="order-sheet">
      <View className="flex-1 gap-5 pb-6">
        <ScrollView contentContainerClassName="gap-5" showsVerticalScrollIndicator={false}>
          <View className="flex-row items-center gap-2.5 pr-12">
            <Text variant="display-sm" accessibilityRole="header">
              {role === 'BUYER' ? 'Your order' : 'The order'}
            </Text>
            <View className="rounded-full bg-primary-soft px-2.5 py-1">
              <Text variant="caption" weight="semibold" className="text-primary" testID="order-tag">
                {paidTag(order)}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <Text variant="body-sm" className="flex-1 text-grey-300" numberOfLines={2}>
              {`${category} · ${otherName}`}
            </Text>
            <Text variant="body-sm" weight="semibold">
              {formatMoney(order.priceAmount, order.currency)}
            </Text>
          </View>
          <View>
            {order.payments.map((payment) => (
              <PaymentRow
                key={payment.position}
                payment={payment}
                currency={order.currency}
                when={paymentStatusLine(payment, order)}
              />
            ))}
          </View>
          {order.status === 'ACTIVE' ? (
            <View className="flex-row items-center justify-between rounded-lg bg-primary-soft px-4 py-3">
              <Text variant="body-sm" className="text-grey-400">
                Held by Shoppa
              </Text>
              <Text variant="body-sm" weight="semibold" testID="order-held">
                {formatMoney(order.heldAmount, order.currency)}
              </Text>
            </View>
          ) : null}
          <Text variant="body-sm" className="text-grey-400" testID="order-note">
            {orderNote(order, role, otherName)}
          </Text>
        </ScrollView>
        {buyerActs ? (
          <View className="gap-2.5">
            {left ? <Button label="Make a payment" variant="soft" onPress={onMakePayment} testID="order-pay" /> : null}
            <Button
              label={left ? 'Pay the rest and confirm' : 'Confirm delivery'}
              onPress={onConfirm}
              testID="order-confirm"
            />
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}
