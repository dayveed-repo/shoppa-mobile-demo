import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { View } from 'react-native';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { TabHeader } from '@/components/ui/TabHeader';
import { Text } from '@/components/ui/Text';
import { useSession } from '@/features/auth/session-provider';
import { useMe } from '@/features/auth/use-me';
import { formatPhone } from '@/features/auth/rules';
import { getErrorMessage } from '@/lib/errors';

/** Placeholder Account until the profile feature is planned: who's signed in, and Log out. */
export default function AccountTab() {
  const { signOut } = useSession();
  const me = useMe();

  return (
    <View className="flex-1 bg-white">
      <TabHeader title="Account" />
      {me.isPending ? (
        <BrandLoader message="Loading your account…" />
      ) : me.isError ? (
        <ErrorState message={getErrorMessage(me.error)} onRetry={() => me.refetch()} />
      ) : (
        <>
          <View className="flex-1 items-center justify-center gap-2.5 px-8">
            <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-grey-25">
              {me.data.avatarUrl ? (
                <Image
                  source={{ uri: me.data.avatarUrl }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                  accessibilityLabel="Your profile photo"
                  testID="account-avatar"
                />
              ) : (
                <Icon name="user-filled" size={56} color="grey-100" />
              )}
            </View>
            <Text variant="body" weight="semibold">{`${me.data.firstName} ${me.data.lastName}`}</Text>
            <Text variant="body-sm" className="text-grey-300">
              {formatPhone(me.data.phone)}
            </Text>
            {__DEV__ ? (
              <Link href="/dev/design-system" className="mt-2">
                <Text variant="body-sm" weight="semibold" className="text-primary">
                  Open design system preview
                </Text>
              </Link>
            ) : null}
          </View>
          <View className="px-5 pb-4">
            <Button label="Log out" loadingLabel="Logging out…" variant="soft" onPress={signOut} />
          </View>
        </>
      )}
    </View>
  );
}
