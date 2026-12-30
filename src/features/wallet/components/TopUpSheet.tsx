import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { formatBudgetInput, formatMoney, parseBudget } from '@/features/post/money';
import { getErrorMessage } from '@/lib/errors';

import { useTopUp } from '../use-wallet';
import { QUICK_TOP_UPS, TOP_UP_LIMITS_LINE, topUpError, type Wallet } from '../wallet-api';

export type TopUpSheetProps = {
  visible: boolean;
  /** Used for the wallet cap check before sending. */
  wallet: Wallet | undefined;
  /** Whole naira to start with, e.g. what a payment is short by. */
  initialAmount?: number | null;
  onClose: () => void;
  /** After the money is in, with the whole-naira amount added. */
  onDone: (amount: number) => void;
};

/**
 * "Top up your wallet" (approved mockup "Top up sheet"): amount, quick
 * amounts, the limits, and Top up. Mock money: there's no payment method.
 */
export function TopUpSheet({ visible, wallet, initialAmount = null, onClose, onDone }: TopUpSheetProps) {
  const [amount, setAmount] = useState<number | null>(initialAmount);
  const [error, setError] = useState<string | null>(null);
  const topUp = useTopUp();
  const { reset } = topUp;

  // Each opening starts from the given amount, with a fresh request.
  useEffect(() => {
    if (visible) {
      setAmount(initialAmount);
      setError(null);
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on opening, not on every reset change
  }, [visible, initialAmount]);

  const check = topUpError(amount, wallet?.balanceAmount ?? 0);
  const ready = amount !== null && !check;

  async function submit() {
    if (amount === null) return;
    setError(null);
    try {
      await topUp.mutateAsync(amount);
      onDone(amount);
    } catch (failure) {
      setError(getErrorMessage(failure));
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.72} testID="top-up-sheet">
      <View className="gap-6">
        <Text variant="display-sm" accessibilityRole="header">
          Top up your wallet
        </Text>
        <TextField
          label="Amount"
          prefix="₦"
          placeholder="e.g. 20,000"
          keyboardType="number-pad"
          value={formatBudgetInput(amount)}
          onChangeText={(text) => setAmount(parseBudget(text))}
          error={check}
          testID="top-up-amount"
        />
        <View className="flex-row flex-wrap gap-2">
          {QUICK_TOP_UPS.map((quick) => (
            <Pill
              key={quick}
              label={formatMoney(quick * 100)}
              variant={amount === quick ? 'solid' : 'soft'}
              onPress={() => setAmount(quick)}
              testID={`top-up-quick-${quick}`}
            />
          ))}
        </View>
        <Text variant="caption" className="text-grey-300" testID="top-up-limits">
          {TOP_UP_LIMITS_LINE}
        </Text>
        <Button
          label={ready ? `Top up ${formatMoney(amount * 100)}` : 'Top up'}
          loadingLabel="Topping up…"
          disabled={!ready}
          error={error}
          onPress={submit}
          testID="top-up-submit"
        />
      </View>
    </BottomSheet>
  );
}
