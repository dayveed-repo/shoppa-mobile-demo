import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { WelcomeShapes } from '@/features/auth/components/WelcomeShapes';
import { useSession } from '@/features/auth/session-provider';

/** Shown once, right after sign-up (Figma "Welcome"). */
export default function Welcome() {
  const { finishWelcome } = useSession();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-primary">
      <StatusBar style="light" />
      <WelcomeShapes />
      <SafeAreaView className="flex-1" edges={['top']}>
        <View className="flex-1 items-center justify-center gap-14 px-11">
          <Icon name="bag-filled" size={36} color="white" />
          <View className="gap-1.5">
            <Text variant="display" className="text-center text-white" accessibilityRole="header">
              Welcome to Shoppa
            </Text>
            <Text variant="body-sm" className="text-center text-white">
              Clear your shopping list quick and easy.
            </Text>
          </View>
        </View>
      </SafeAreaView>
      <View className="px-5 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <Button label="Continue to Home" variant="white" onPress={finishWelcome} testID="welcome-continue" />
      </View>
    </View>
  );
}
