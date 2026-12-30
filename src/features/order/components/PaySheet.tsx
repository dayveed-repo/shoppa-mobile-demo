import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { formatMoney, type Currency } from '@/features/post/money';
import { walletKeys, type Wallet } from '@/features/wallet/wallet-api';
import { getErrorMessage } from '@/lib/errors';

import { shortfallOf, type OrderPayment } from '../order-api';
import { payButtonLabel, selectedTotal } from '../payment-plan';

import { PaymentPicker } from './PaymentPicker';
import { topUpFor, WalletLine } from './WalletLine';

export type PaySheetProps = {
  visible: boolean;
  /** "Pay Adamu G." or "Make a payment". */
  title: string;
  /** "Grocery (food stuffs) · 3 Instalments", with the price beside it. */
  subtitle: string;
  priceAmount: number;
  currency: Currency;
  /** The payments that can be paid, in order. */
  payments: OrderPayment[];
  whenOf: (payment: OrderPayment, index: number) => string;
  wallet: Wallet | undefined;
  /** Pays the first `count`; rejects with the API's error. */
  pay: (count: number) => Promise<unknown>;
  onClose: () => void;
  /** Whole naira to top up, when the wallet is short. */
  onTopUp: (amount: number) => void;
  /** After paying, with the kobo paid. */
  onPaid: (total: number) => void;
};

/**
 * Paying (approved mockups "Pay" and "Pay: not enough"): the payments with
 * in-order tick boxes, the wallet balance, and "Pay ₦X now". When the wallet
 * can't cover what's ticked, it shows how much is missing and offers to top
 * up that amount instead.
 */
export function PaySheet({
  visible,
  title,
  subtitle,
  priceAmount,
  currency,
  payments,
  whenOf,
  wallet,
  pay,
  onClose,
  onTopUp,
  onPaid,
}: PaySheetProps) {
  const [count, setCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Each opening starts with just the next payment ticked.
  useEffect(() => {
    if (visible) {
      setCount(1);
      setError(null);
    }
  }, [visible]);

  const total = selectedTotal(payments, count);
  const shortAmount = wallet ? Math.max(0, total - wallet.balanceAmount) : 0;

  async function submit() {
    setError(null);
    try {
      await pay(count);
      onPaid(total);
    } catch (failure) {
      // The balance changed since it loaded: fetch it again so the shortfall shows.
      if (shortfallOf(failure)) void queryClient.invalidateQueries({ queryKey: walletKeys.all });
      setError(getErrorMessage(failure));
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.82} testID="pay-sheet">
      <View className="flex-1 gap-5 pb-6">
        <ScrollView contentContainerClassName="gap-5" showsVerticalScrollIndicator={false}>
          <Text variant="display-sm" accessibilityRole="header" className="pr-12">
            {title}
          </Text>
          <View className="flex-row items-center justify-between gap-3">
            <Text variant="body-sm" className="flex-1 text-grey-300" numberOfLines={2}>
              {subtitle}
            </Text>
            <Text variant="body-sm" weight="semibold">
              {formatMoney(priceAmount, currency)}
            </Text>
          </View>
          <PaymentPicker payments={payments} whenOf={whenOf} count={count} onChange={setCount} currency={currency} />
          <WalletLine wallet={wallet} shortAmount={shortAmount} />
        </ScrollView>
        {shortAmount > 0 ? (
          <View className="gap-2.5">
            <Button
              label={`Top up ${formatMoney(topUpFor(shortAmount) * 100, currency)}`}
              onPress={() => onTopUp(topUpFor(shortAmount))}
              testID="pay-top-up"
            />
            <Button label="Cancel" variant="soft" onPress={onClose} testID="pay-cancel" />
          </View>
        ) : (
          <Button
            label={payButtonLabel(total, count, payments.length, currency)}
            loadingLabel="Paying…"
            disabled={!wallet}
            error={error}
            onPress={submit}
            testID="pay-submit"
          />
        )}
      </View>
    </BottomSheet>
  );
}
