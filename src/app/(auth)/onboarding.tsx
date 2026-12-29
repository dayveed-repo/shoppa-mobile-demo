import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import { FlowerField } from '@/features/onboarding/FlowerField';
import { useLaunch } from '@/features/onboarding/launch-context';
import { launchTimeline } from '@/features/onboarding/launch-timeline';
import { APPLE_SOON, GOOGLE_SOON, PRIVACY_SOON, TERMS_SOON } from '@/features/onboarding/onboarding-copy';
import { Reveal } from '@/features/onboarding/Reveal';

const shopper = require('../../../assets/images/onboarding-shopper.jpg');

/** Figma's photo size; its 205 px height has no spacing token. */
const PHOTO = { width: 224, height: 205 } as const;
const { intro: at } = launchTimeline;

/**
 * The signed-out first screen (Figma "Splash Screen" > Onboarding). Laid out
 * from the bottom with Figma's gaps, so the buttons sit above the home
 * indicator on every phone. Apple, Google and the legal links aren't built
 * yet and say so (prompts/07-splash.md).
 *
 * On app launch it builds in around the splash's logo: the flowers bloom, the
 * photo grows, the headline and buttons rise one after another. Reached any
 * other way (log out), it's simply there.
 */
export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const launch = useLaunch();
  const [intro] = useState(launch.takeIntro);
  const started = launch.phase !== 'logo';
  // The splash's logo lands on this bag; it shows once the splash has gone.
  const bagHidden = intro && launch.phase !== 'done';
  const bagRef = useRef<ComponentRef<typeof View>>(null);
  const reveal = { intro, started };

  const measureBag = () => {
    if (!intro) return;
    bagRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0) launch.setAnchor({ x: x + width / 2, y: y + height / 2 });
    });
  };

  return (
    <View className="flex-1 bg-primary">
      <StatusBar style="light" />
      <FlowerField intro={intro} started={started} />
      <View className="flex-1 items-center justify-end" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <Reveal
          {...reveal}
          at={at.photo}
          scaleFrom={at.photoScaleFrom}
          spring
          className="overflow-hidden rounded-full bg-grey-25"
          style={PHOTO}
        >
          <Image
            source={shopper}
            contentFit="cover"
            style={{ width: '100%', height: '100%' }}
            testID="onboarding-photo"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        </Reveal>

        <View className="mt-9 items-center self-stretch px-14">
          <View ref={bagRef} onLayout={measureBag} style={{ opacity: bagHidden ? 0 : 1 }}>
            <Icon name="bag-filled" size={36} color="white" testID="onboarding-bag" />
          </View>
          <Reveal {...reveal} at={at.eyebrow}>
            <Text variant="caption" weight="semibold" className="mt-2 text-white/60">
              Welcome to Shoppa
            </Text>
          </Reveal>
          <Reveal {...reveal} at={at.headline} rise={at.headlineRise} testID="onboarding-reveal-headline">
            <Text variant="display" className="mt-2 text-center text-white" accessibilityRole="header">
              {'Post What You Need\nLet Shoppers Do the Rest'}
            </Text>
          </Reveal>
        </View>

        <View className="mt-10 gap-2 self-stretch px-9">
          <Reveal {...reveal} at={at.actions[0]} rise={at.actionRise} testID="onboarding-reveal-apple">
            <Button
              label="Sign up with Apple"
              variant="white"
              icon="apple"
              onPress={() => toast.show(APPLE_SOON, 'info', 'apple')}
              testID="onboarding-apple"
            />
          </Reveal>
          <Reveal {...reveal} at={at.actions[1]} rise={at.actionRise}>
            <Button
              label="Sign up with Google"
              variant="white"
              icon="google"
              onPress={() => toast.show(GOOGLE_SOON, 'info', 'google')}
              testID="onboarding-google"
            />
          </Reveal>
          <Reveal
            {...reveal}
            at={at.actions[2]}
            rise={at.actionRise}
            className="flex-row gap-2"
            testID="onboarding-reveal-account"
          >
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
          </Reveal>
        </View>

        <Reveal {...reveal} at={at.actions[3]} rise={at.actionRise} className="mt-3 self-stretch px-14">
          <Text variant="caption" weight="semibold" className="text-center text-primary-faint">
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
        </Reveal>
      </View>
      <Toast message={toast.toast.message} tone={toast.toast.tone} icon={toast.toast.icon} testID="toast" />
    </View>
  );
}
