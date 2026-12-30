import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { formatMoney, paymentLabel, type Currency } from '@/features/post/money';
import { cn } from '@/lib/cn';

import type { OrderPayment } from '../order-api';

/** One payment: "2nd payment", when it's due or was paid, and its amount (approved mockups "Pay", "Your order"). */
export function PaymentRow({
  payment,
  when,
  currency = 'NGN',
  leading,
  faded = false,
}: {
  payment: OrderPayment;
  when: string;
  currency?: Currency;
  /** E.g. the picker's tick box. */
  leading?: ReactNode;
  faded?: boolean;
}) {
  return (
    <View
      className={cn('flex-row items-center gap-3 py-2.5', faded && 'opacity-40')}
      testID={`payment-${payment.position}`}
    >
      {leading}
      <View className="flex-1 gap-0.5">
        <Text variant="body-sm" weight="semibold">
          {paymentLabel(payment.position - 1)}
        </Text>
        <Text variant="caption" className="text-grey-300" testID={`payment-${payment.position}-when`}>
          {when}
        </Text>
      </View>
      <Text variant="body-sm" weight="semibold">
        {formatMoney(payment.amount, currency)}
      </Text>
    </View>
  );
}
