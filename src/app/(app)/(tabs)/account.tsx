import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { TabHeader } from '@/components/ui/TabHeader';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import { useSession } from '@/features/auth/session-provider';
import { useMe } from '@/features/auth/use-me';
import { WalletCard } from '@/features/wallet/components/WalletCard';
import { useWallet } from '@/features/wallet/use-wallet';
import { getErrorMessage } from '@/lib/errors';

import { ACCOUNT_COPIED } from '../wallet';

/**
 * Account (Figma "Account", approved mockup "Account"): who's signed in, the
 * wallet card (tap to open Wallet) and Log out. Figma's other rows wait for
 * their features.
 */
export default function AccountTab() {
  const { signOut } = useSession();
  const me = useMe();
  const wallet = useWallet();
  const toast = useToast();

  let walletPart;
  if (wallet.isPending) {
    walletPart = (
      <View className="h-[200px]">
        <BrandLoader message="Loading your wallet…" />
      </View>
    );
  } else if (wallet.isError) {
    walletPart = (
      <ErrorState
        title="We couldn’t load your wallet"
        message={getErrorMessage(wallet.error)}
        onRetry={() => wallet.refetch()}
      />
    );
  } else {
    walletPart = (
      <WalletCard
        wallet={wallet.data}
        onPress={() => router.push('/wallet')}
        onCopied={() => toast.show(ACCOUNT_COPIED, 'info', 'copy')}
      />
    );
  }

  return (
    <View className="flex-1 bg-white">
      <TabHeader title="Account" />
      {me.isPending ? (
        <BrandLoader message="Loading your account…" />
      ) : me.isError ? (
        <ErrorState message={getErrorMessage(me.error)} onRetry={() => me.refetch()} />
      ) : (
        <>
          <ScrollView contentContainerClassName="gap-6 px-5 pb-6 pt-5">
            <View className="flex-row items-center gap-3.5">
              <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-grey-25">
                {me.data.avatarUrl ? (
                  <Image
                    source={{ uri: me.data.avatarUrl }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    accessibilityLabel="Your profile photo"
                    testID="account-avatar"
                  />
                ) : (
                  <Icon name="user-filled" size={32} color="grey-100" />
                )}
              </View>
              <View className="flex-1 gap-0.5">
                <Text variant="body" weight="semibold" numberOfLines={1}>{`${me.data.firstName} ${me.data.lastName}`}</Text>
                <Text variant="body-sm" className="text-grey-300" numberOfLines={1} testID="account-email">
                  {me.data.email}
                </Text>
              </View>
            </View>
            {walletPart}
            {__DEV__ ? (
              <Link href="/dev/design-system">
                <Text variant="body-sm" weight="semibold" className="text-primary">
                  Open design system preview
                </Text>
              </Link>
            ) : null}
          </ScrollView>
          <View className="px-5 pb-4">
            <Button label="Log out" loadingLabel="Logging out…" variant="soft" onPress={signOut} />
          </View>
        </>
      )}
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}
