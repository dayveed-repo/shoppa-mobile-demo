import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import type { Currency } from '@/features/post/money';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

import type { OrderPayment } from '../order-api';
import { canToggle, toggleCount } from '../payment-plan';

import { PaymentRow } from './PaymentRow';

export const IN_ORDER_HINT = 'Payments go in order: add the next one, or untick from the last. You can’t skip one.';

function TickBox({ checked, locked }: { checked: boolean; locked: boolean }) {
  return (
    <View
      className={cn(
        'h-[22px] w-[22px] items-center justify-center rounded-sm',
        checked ? (locked ? 'bg-primary-muted' : 'bg-primary') : 'border-2 border-grey-150 bg-white',
      )}
    >
      {checked ? (
        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
          <Path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke={colors.white}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : null}
    </View>
  );
}

/**
 * Tick boxes for the payments left, in order only (prompts/08-wallet-payments.md):
 * the first is always ticked, only the next one can be added and only the last
 * ticked one taken off. Rows that can't be reached yet are faded.
 */
export function PaymentPicker({
  payments,
  whenOf,
  count,
  onChange,
  currency,
}: {
  payments: OrderPayment[];
  whenOf: (payment: OrderPayment, index: number) => string;
  count: number;
  onChange: (count: number) => void;
  currency?: Currency;
}) {
  const available = payments.length;
  return (
    <View testID="payment-picker">
      {payments.map((payment, index) => {
        const checked = index < count;
        const changeable = canToggle(count, index, available);
        return (
          <Pressable
            key={payment.position}
            onPress={() => onChange(toggleCount(count, index, available))}
            disabled={!changeable}
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled: !changeable }}
            accessibilityHint={index === 0 ? 'Always paid first' : undefined}
            testID={`pick-${payment.position}`}
          >
            <PaymentRow
              payment={payment}
              when={whenOf(payment, index)}
              currency={currency}
              faded={index > count}
              leading={<TickBox checked={checked} locked={index === 0} />}
            />
          </Pressable>
        );
      })}
      {available > 1 ? (
        <Text variant="caption" className="pt-1 text-grey-300">
          {IN_ORDER_HINT}
        </Text>
      ) : null}
    </View>
  );
}
