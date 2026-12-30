import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { formatMoney } from '@/features/post/money';
import { walletKeys, type Wallet } from '@/features/wallet/wallet-api';
import { getErrorMessage } from '@/lib/errors';

import { shortfallOf, type Order } from '../order-api';
import { formatDueDate, unpaidPayments } from '../payment-plan';

import { PaymentRow } from './PaymentRow';
import { topUpFor, WalletLine } from './WalletLine';

export type ConfirmSheetProps = {
  visible: boolean;
  order: Order;
  /** The shopper's first name. */
  shopper: string;
  wallet: Wallet | undefined;
  confirm: () => Promise<unknown>;
  onClose: () => void;
  onTopUp: (amount: number) => void;
  onConfirmed: () => void;
};

/**
 * "Got your items?" (approved mockup "Confirm delivery"): what's left is paid
 * now, then the shopper gets the full price. It can't be undone, so it says so.
 */
export function ConfirmSheet({
  visible,
  order,
  shopper,
  wallet,
  confirm,
  onClose,
  onTopUp,
  onConfirmed,
}: ConfirmSheetProps) {
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const left = unpaidPayments(order);
  const price = formatMoney(order.priceAmount, order.currency);
  const shortAmount = wallet ? Math.max(0, order.leftAmount - wallet.balanceAmount) : 0;

  useEffect(() => {
    if (visible) setError(null);
  }, [visible]);

  async function submit() {
    setError(null);
    try {
      await confirm();
      onConfirmed();
    } catch (failure) {
      if (shortfallOf(failure)) void queryClient.invalidateQueries({ queryKey: walletKeys.all });
      setError(getErrorMessage(failure));
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={left.length ? 0.72 : 0.48} testID="confirm-sheet">
      <View className="flex-1 gap-5 pb-6">
        <ScrollView contentContainerClassName="gap-5" showsVerticalScrollIndicator={false}>
          <Text variant="display-sm" accessibilityRole="header" className="pr-12">
            Got your items?
          </Text>
          <Text variant="body-sm" className="text-grey-400" testID="confirm-message">
            {`${left.length ? 'Pay what’s left to confirm. ' : ''}Shoppa then pays ${shopper} the full ${price}. You can’t undo this.`}
          </Text>
          {left.length ? (
            <View>
              {left.map((payment) => (
                <PaymentRow
                  key={payment.position}
                  payment={payment}
                  currency={order.currency}
                  when={`Due ${formatDueDate(payment.dueOn)}, paid now`}
                />
              ))}
            </View>
          ) : null}
          {left.length ? <WalletLine wallet={wallet} shortAmount={shortAmount} /> : null}
        </ScrollView>
        <View className="gap-2.5">
          {shortAmount > 0 ? (
            <Button
              label={`Top up ${formatMoney(topUpFor(shortAmount) * 100, order.currency)}`}
              onPress={() => onTopUp(topUpFor(shortAmount))}
              testID="confirm-top-up"
            />
          ) : (
            <Button
              label={
                left.length ? `Pay ${formatMoney(order.leftAmount, order.currency)} and confirm` : 'Confirm delivery'
              }
              loadingLabel="Confirming…"
              disabled={left.length > 0 && !wallet}
              error={error}
              onPress={submit}
              testID="confirm-submit"
            />
          )}
          <Button label="Not yet" variant="soft" onPress={onClose} testID="confirm-cancel" />
        </View>
      </View>
    </BottomSheet>
  );
}
