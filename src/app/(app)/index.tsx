import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/ui/BrandLoader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useSession } from '@/features/auth/session-provider';
import { useMe } from '@/features/auth/use-me';
import { getErrorMessage } from '@/lib/errors';

/** Placeholder Home until the Home feature is planned: who's signed in, and Log out. */
export default function Home() {
  const { signOut } = useSession();
  const me = useMe();

  if (me.isPending) return <BrandLoader message="Loading your account…" />;
  if (me.isError) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <ErrorState message={getErrorMessage(me.error)} onRetry={() => me.refetch()} />
      </SafeAreaView>
    );
  }

  const user = me.data;
  return (
    <SafeAreaView className="flex-1 bg-white px-5" edges={['top', 'bottom']}>
      <View className="flex-1 items-center justify-center gap-4">
        <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-grey-25">
          {user.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              accessibilityLabel="Your profile photo"
              testID="home-avatar"
            />
          ) : (
            <Icon name="user-filled" size={56} color="grey-100" />
          )}
        </View>
        <Text variant="display">{`Hi, ${user.firstName}`}</Text>
        <Text variant="body-sm" className="text-center text-grey-300">
          Home is on its way. For now you can log out and back in.
        </Text>
        {__DEV__ ? (
          <Link href="/dev/design-system" className="mt-2">
            <Text variant="body-sm" weight="semibold" className="text-primary">
              Open design system preview
            </Text>
          </Link>
        ) : null}
      </View>
      <View className="pb-3">
        <Button label="Log out" loadingLabel="Logging out…" variant="soft" onPress={signOut} />
      </View>
    </SafeAreaView>
  );
}
