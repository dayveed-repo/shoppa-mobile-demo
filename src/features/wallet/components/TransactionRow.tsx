import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

import { transactionTime } from '../transaction-groups';
import { formatSignedMoney, type WalletTransaction } from '../wallet-api';

/** One history row (Figma "wallet"): what it was and when, and the amount, green when money came in. */
export function TransactionRow({ transaction }: { transaction: WalletTransaction }) {
  const moneyIn = transaction.amount > 0;
  return (
    <View
      className="flex-row items-start justify-between gap-4 border-b border-grey-25 py-3.5"
      testID={`transaction-${transaction.id}`}
    >
      <View className="flex-1 gap-1.5">
        <Text variant="body-sm" weight="semibold" numberOfLines={2}>
          {transaction.title}
        </Text>
        <Text variant="caption" className="text-grey-300">
          {transactionTime(transaction.createdAt)}
        </Text>
      </View>
      <Text
        variant="body-sm"
        weight="semibold"
        className={cn(moneyIn ? 'text-success' : 'text-ink-strong')}
        accessibilityLabel={`${moneyIn ? 'In' : 'Out'} ${formatSignedMoney(transaction.amount).slice(1)}`}
        testID={`transaction-${transaction.id}-amount`}
      >
        {formatSignedMoney(transaction.amount)}
      </Text>
    </View>
  );
}
