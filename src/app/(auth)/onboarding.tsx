import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import { FlowerField } from '@/features/onboarding/FlowerField';
import { APPLE_SOON, GOOGLE_SOON, PRIVACY_SOON, TERMS_SOON } from '@/features/onboarding/onboarding-copy';

const shopper = require('../../../assets/images/onboarding-shopper.jpg');

/** Figma's photo size; its 205 px height has no spacing token. */
const PHOTO = { width: 224, height: 205 } as const;

/**
 * The signed-out first screen (Figma "Splash Screen" > Onboarding). Laid out
 * from the bottom with Figma's gaps, so the buttons sit above the home
 * indicator on every phone. Apple, Google and the legal links aren't built
 * yet and say so (prompts/07-splash.md).
 */
export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  return (
    <View className="flex-1 bg-primary">
      <StatusBar style="light" />
      <FlowerField />
      <View className="flex-1 items-center justify-end" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <View
          className="overflow-hidden rounded-full bg-grey-25"
          style={PHOTO}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Image
            source={shopper}
            contentFit="cover"
            style={{ width: '100%', height: '100%' }}
            testID="onboarding-photo"
          />
        </View>

        <View className="mt-9 items-center self-stretch px-14">
          <Icon name="bag-filled" size={36} color="white" testID="onboarding-bag" />
          <Text variant="caption" weight="semibold" className="mt-2 text-white/60">
            Welcome to Shoppa
          </Text>
          <Text variant="display" className="mt-2 text-center text-white" accessibilityRole="header">
            {'Post What You Need\nLet Shoppers Do the Rest'}
          </Text>
        </View>

        <View className="mt-10 gap-2 self-stretch px-9">
          <Button
            label="Sign up with Apple"
            variant="white"
            icon="apple"
            onPress={() => toast.show(APPLE_SOON, 'info', 'apple')}
            testID="onboarding-apple"
          />
          <Button
            label="Sign up with Google"
            variant="white"
            icon="google"
            onPress={() => toast.show(GOOGLE_SOON, 'info', 'google')}
            testID="onboarding-google"
          />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Button label="Login" variant="glass" onPress={() => router.push('/login')} testID="onboarding-login" />
            </View>
            <View className="flex-1">
              <Button
                label="Sign Up"
                variant="white"
                onPress={() => router.push('/signup/phone')}
                testID="onboarding-signup"
              />
            </View>
          </View>
        </View>

        <Text variant="caption" weight="semibold" className="mt-3 self-stretch px-14 text-center text-primary-faint">
          {'By continuing, you are agreeing to our '}
          <Text
            variant="caption"
            weight="bold"
            className="text-white underline"
            accessibilityRole="link"
            onPress={() => toast.show(TERMS_SOON, 'info', 'document')}
            testID="onboarding-terms"
          >
            Terms and Conditions
          </Text>
          {' and '}
          <Text
            variant="caption"
            weight="bold"
            className="text-white underline"
            accessibilityRole="link"
            onPress={() => toast.show(PRIVACY_SOON, 'info', 'document')}
            testID="onboarding-privacy"
          >
            Privacy Policy
          </Text>
        </Text>
      </View>
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}
