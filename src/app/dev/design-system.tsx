import { Redirect } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image as RNImage, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarPicker } from '@/components/ui/AvatarPicker';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { icons, type IconName } from '@/components/ui/icons.generated';
import { OtpInput } from '@/components/ui/OtpInput';
import { Pill } from '@/components/ui/Pill';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Text, type TextVariant } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { Toast, useToast } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';
import { colors } from '@/theme/tokens';

// Any bundled picture stands in for a chosen profile photo.
const samplePhoto: string = RNImage.resolveAssetSource(require('@/assets/images/icon.png'))?.uri ?? 'icon.png';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Dev-only catalogue of every design-system part, for checking against Figma
 * on a device. Production builds redirect home.
 */
export default function DesignSystemPreview() {
  if (!__DEV__) return <Redirect href="/(app)/index" />;
  return <Preview />;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3 border-b border-grey-50 py-6">
      <Text variant="title">{title}</Text>
      {children}
    </View>
  );
}

function OnPurple({ children }: { children: ReactNode }) {
  return <View className="gap-3 rounded-xl bg-primary p-5">{children}</View>;
}

const typeSamples: { variant: TextVariant; label: string }[] = [
  { variant: 'display', label: 'Display 24 · Clash Grotesk' },
  { variant: 'display-sm', label: 'Display small 20 · Clash Grotesk' },
  { variant: 'title', label: 'Title 18 · Clash Grotesk' },
  { variant: 'heading', label: 'Heading 20 · Onest Bold' },
  { variant: 'body-lg', label: 'Body large 18 · SemiBold' },
  { variant: 'body', label: 'Body 16 · Regular' },
  { variant: 'body-sm', label: 'Body small 14 · Regular' },
  { variant: 'caption', label: 'Caption 12 · Medium' },
];

function Preview() {
  const [payError, setPayError] = useState<string | null>(null);
  const [loaderKey, setLoaderKey] = useState(0);
  const [failNext, setFailNext] = useState(true);
  const [code, setCode] = useState('');
  const [sheetCode, setSheetCode] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const page = useToast();
  const sheet = useToast();

  const payThatFails = async () => {
    setPayError(null);
    await wait(1500);
    if (failNext) {
      setFailNext(false);
      setPayError(getErrorMessage(new ApiError(503)));
      throw new ApiError(503);
    }
    setFailNext(true);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <ScrollView
        contentContainerClassName="px-5 pb-16"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center gap-3 pt-2">
          <Text variant="display">Design system</Text>
        </View>
        <Text variant="body-sm" className="text-grey-300">
          Dev only. Compare with the Figma file and the approved mockup.
        </Text>

        <Section title="Colours">
          <View className="flex-row flex-wrap gap-3">
            {Object.entries(colors).map(([name, value]) => (
              <View key={name} className="w-[72px] gap-1">
                <View
                  className="h-12 rounded-sm border border-grey-50"
                  style={{ backgroundColor: value }}
                />
                <Text variant="caption" numberOfLines={1}>
                  {name}
                </Text>
                <Text variant="caption" className="text-grey-300">
                  {value}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Type">
          {typeSamples.map(({ variant, label }) => (
            <Text key={variant} variant={variant}>
              {label}
            </Text>
          ))}
        </Section>

        <Section title="Icons">
          <View className="flex-row flex-wrap gap-4">
            {(Object.keys(icons) as IconName[]).map((name) => (
              <View key={name} className="w-[64px] items-center gap-1">
                <Icon name={name} />
                <Text variant="caption" className="text-center text-grey-300" numberOfLines={1}>
                  {name}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Buttons">
          <Button label="Continue" onPress={() => wait(1500)} />
          <Button
            label="Pay ₦12,500"
            loadingLabel="Paying…"
            onPress={payThatFails}
            error={payError}
            accessibilityHint="Fails the first time, then succeeds"
          />
          <Text variant="caption" className="text-grey-300">
            Pay fails once (server error), then succeeds on retry. Tap fast: only one press counts.
          </Text>
          <Button label="Disabled" disabled />
          <Button label="Always loading" loading />
          <OnPurple>
            <Button label="Sign up with Apple" variant="white" icon="apple" />
            <Button label="Sign up with Google" variant="white" icon="google" />
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Button label="Login" variant="glass" />
              </View>
              <View className="flex-1">
                <Button label="Sign Up" variant="white" onPress={() => wait(1500)} />
              </View>
            </View>
          </OnPurple>
          <Button label="Soft button" variant="soft" />
        </Section>

        <Section title="Pills and icon buttons">
          <View className="flex-row flex-wrap gap-3">
            <Pill label="View Shopper" />
            <Pill label="Make Payment" onPress={() => wait(1500)} />
            <Pill label="Send" variant="solid" onPress={() => wait(1500)} />
            <Pill label="Try again" variant="outline" />
            <Pill label="Disabled" disabled />
          </View>
          <View className="flex-row gap-3">
            <IconButton icon="chevron-left" accessibilityLabel="Go back" />
            <IconButton icon="close" accessibilityLabel="Close" />
            <IconButton icon="dots" accessibilityLabel="More" />
          </View>
        </Section>

        <Section title="Text fields">
          <TextField label="Full name" placeholder="enter name" autoComplete="name" />
          <TextField label="Phone number" variant="phone" placeholder="enter number" />
          <TextField label="Password" variant="password" hint="8+ characters" placeholder="••••••••" />
          <TextField label="Email" placeholder="enter email" error="Enter a valid email address." />
        </Section>

        <Section title="Sign-up pieces">
          <ProgressSteps current={1} />
          <ProgressSteps current={2} />
          <ProgressSteps current={3} />
          <OtpInput value={code} onChange={setCode} />
          <OtpInput value="647239" onChange={() => undefined} error />
          <View className="flex-row justify-around">
            <AvatarPicker uri={hasPhoto ? samplePhoto : null} onPress={() => setHasPhoto((v) => !v)} />
            <AvatarPicker uri={samplePhoto} onPress={() => setHasPhoto((v) => !v)} />
          </View>
          <View className="flex-row flex-wrap gap-3">
            <Pill label="Show error toast" variant="outline" onPress={() => page.show('Incorrect Code')} />
            <Pill label="Show info toast" variant="outline" onPress={() => page.show('Code sent', 'info')} />
            <Pill label="Open code sheet" onPress={() => setSheetOpen(true)} />
          </View>
        </Section>

        <Section title="Brand loader">
          <View className="h-56 rounded-xl border border-grey-50">
            <BrandLoader key={loaderKey} message="Loading your lists…" />
          </View>
          <View className="flex-row items-center gap-3">
            <BrandLoader size="compact" delayMs={0} />
            <Text variant="body-sm" className="text-grey-300">
              Compact size
            </Text>
          </View>
          <Pill label="Replay (shows after 300 ms)" variant="outline" onPress={() => setLoaderKey((k) => k + 1)} />
        </Section>

        <Section title="Empty and error states">
          <View className="rounded-xl border border-grey-50">
            <EmptyState
              icon="message"
              title="No messages yet"
              message="Chats with shoppers show up here once you get an offer."
            />
          </View>
          <View className="rounded-xl border border-grey-50">
            <EmptyState
              icon="document"
              title="No lists yet"
              message="Post what you need and shoppers nearby will send offers."
              action={{ label: 'Post a list', onPress: () => undefined }}
            />
          </View>
          <View className="rounded-xl border border-grey-50">
            <ErrorState
              message={getErrorMessage(new TypeError('Network request failed'))}
              onRetry={() => wait(1500)}
            />
          </View>
        </Section>
      </ScrollView>

      <Toast {...page.toast} />

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        overlay={<Toast {...sheet.toast} />}
      >
        <View className="gap-[35px]">
          <View className="gap-1">
            <Text variant="display-sm">
              Verify your Phone Number
            </Text>
            <Text variant="body-sm" className="text-grey-200">
              Enter the OTP we sent to your phone number
            </Text>
          </View>
          <OtpInput
            value={sheetCode}
            onChange={setSheetCode}
            error={sheetCode.length === 6 && sheetCode !== '123456'}
            onComplete={(value) => {
              if (value !== '123456') sheet.show('Incorrect Code');
            }}
            autoFocus
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}
