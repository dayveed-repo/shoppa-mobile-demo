import { View } from 'react-native';

import { InlineLoader } from '@/components/ui/InlineLoader';
import { Text } from '@/components/ui/Text';
import { formatMoney } from '@/features/post/money';
import { WALLET_LIMITS, type Wallet } from '@/features/wallet/wallet-api';

/** "Wallet balance ₦60,460", and in red how much is missing when it isn't enough (approved mockup "Pay: not enough"). */
export function WalletLine({ wallet, shortAmount }: { wallet: Wallet | undefined; shortAmount: number }) {
  return (
    <View className="flex-row items-center justify-between rounded-lg bg-grey-25 px-4 py-3" testID="wallet-line">
      <Text variant="body-sm" className="text-grey-400">
        Wallet balance
      </Text>
      {wallet ? (
        <View className="items-end">
          <Text variant="body-sm" weight="semibold" testID="wallet-line-balance">
            {formatMoney(wallet.balanceAmount, wallet.currency)}
          </Text>
          {shortAmount > 0 ? (
            <Text variant="caption" weight="semibold" className="text-danger" testID="wallet-line-short">
              {`${formatMoney(shortAmount, wallet.currency)} short`}
            </Text>
          ) : null}
        </View>
      ) : (
        <InlineLoader color="primary" />
      )}
    </View>
  );
}

/** What to top up to cover a shortfall: whole naira, rounded up, at least ₦100. */
export function topUpFor(shortAmount: number): number {
  return Math.max(WALLET_LIMITS.topUpMin, Math.ceil(shortAmount / 100));
}
