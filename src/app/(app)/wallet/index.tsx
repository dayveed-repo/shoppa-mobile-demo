import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import { formatMoney } from '@/features/post/money';
import { TopUpSheet } from '@/features/wallet/components/TopUpSheet';
import { TransactionRow } from '@/features/wallet/components/TransactionRow';
import { WalletCard } from '@/features/wallet/components/WalletCard';
import { groupByMonth } from '@/features/wallet/transaction-groups';
import { useWallet, useWalletTransactions } from '@/features/wallet/use-wallet';
import type { WalletTransaction } from '@/features/wallet/wallet-api';
import { getErrorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

export const ACCOUNT_COPIED = 'Account number copied';

/**
 * The wallet (Figma "wallet", approved mockup "Wallet"): the balance card,
 * Top up wallet, and the history by month, 20 at a time as the user scrolls.
 */
export default function WalletScreen() {
  const wallet = useWallet();
  const history = useWalletTransactions();
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([wallet.refetch(), history.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [wallet, history]);

  const loadMore = () => {
    if (history.hasNextPage && !history.isFetchingNextPage && !history.isFetchNextPageError) {
      void history.fetchNextPage();
    }
  };

  let body;
  if (wallet.isPending) {
    body = <BrandLoader message="Loading your wallet…" />;
  } else if (wallet.isError) {
    body = <ErrorState message={getErrorMessage(wallet.error)} onRetry={() => wallet.refetch()} />;
  } else {
    const header = (
      <View className="gap-4 pb-2">
        <WalletCard wallet={wallet.data} onCopied={() => toast.show(ACCOUNT_COPIED, 'info', 'copy')} />
        <Button label="Top up wallet" onPress={() => setTopUpOpen(true)} testID="wallet-top-up" />
        <Text variant="title" accessibilityRole="header" className="mt-1">
          Transactions
        </Text>
      </View>
    );

    let empty;
    if (history.isPending) {
      empty = (
        <View className="py-10">
          <BrandLoader message="Loading your transactions…" />
        </View>
      );
    } else if (history.isError) {
      empty = (
        <ErrorState
          title="We couldn’t load your transactions"
          message={getErrorMessage(history.error)}
          onRetry={() => history.refetch()}
        />
      );
    } else {
      empty = (
        <EmptyState
          icon="money-hand"
          title="No transactions yet"
          message="Top-ups and payments will show here."
          testID="wallet-empty"
        />
      );
    }

    body = (
      <SectionList<WalletTransaction>
        sections={groupByMonth(history.transactions)}
        keyExtractor={(transaction) => transaction.id}
        renderItem={({ item }) => <TransactionRow transaction={item} />}
        renderSectionHeader={({ section }) => (
          <Text variant="caption" weight="medium" className="bg-white pt-3 text-grey-300" testID="wallet-month">
            {section.title}
          </Text>
        )}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          history.isFetchingNextPage ? (
            <View className="items-center py-4" testID="wallet-loading-more">
              <InlineLoader color="primary" />
            </View>
          ) : history.isFetchNextPageError ? (
            <View className="flex-row items-center justify-center gap-3 py-4" testID="wallet-load-more-failed">
              <Text variant="body-sm" className="text-grey-300">
                Couldn’t load more.
              </Text>
              <Pill label="Retry" variant="outline" onPress={() => history.fetchNextPage()} />
            </View>
          ) : undefined
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        contentContainerClassName="px-5 pb-10"
        testID="wallet-list"
      />
    );
  }

  return (
    <View className="flex-1 bg-white" testID="wallet-screen">
      <SafeAreaView edges={['top']} className="flex-row items-center px-5 pb-4 pt-2">
        <IconButton icon="chevron-left" accessibilityLabel="Back" onPress={() => router.back()} testID="back" />
        <Text variant="body" weight="semibold" accessibilityRole="header" className="mr-8 flex-1 text-center">
          Wallet
        </Text>
      </SafeAreaView>
      <View className="flex-1">{body}</View>
      <TopUpSheet
        visible={topUpOpen}
        wallet={wallet.data}
        onClose={() => setTopUpOpen(false)}
        onDone={(amount) => {
          setTopUpOpen(false);
          toast.show(`Added ${formatMoney(amount * 100)} to your wallet`, 'info');
        }}
      />
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}
