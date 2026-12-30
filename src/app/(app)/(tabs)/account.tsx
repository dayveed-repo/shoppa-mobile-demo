import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrandLoader } from "@/components/ui/BrandLoader";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { Toast, useToast } from "@/components/ui/Toast";
import { verifyResetCode } from "@/features/account/account-api";
import { takeAccountNotice } from "@/features/account/account-notice";
import { SettingsRow } from "@/features/account/components/SettingsRow";
import { SettingsSection } from "@/features/account/components/SettingsSection";
import { useRequestResetCode } from "@/features/account/use-account";
import { CodeSheet } from "@/features/auth/components/CodeSheet";
import { maskPhone } from "@/features/auth/rules";
import { useSession } from "@/features/auth/session-provider";
import { useMe } from "@/features/auth/use-me";
import { WalletCard } from "@/features/wallet/components/WalletCard";
import { useWallet } from "@/features/wallet/use-wallet";
import { getErrorMessage } from "@/lib/errors";

import { ACCOUNT_COPIED } from "../wallet";

/** Rows whose features come later: tapping one says so (prompts/09-profile-password.md). */
export const COMING_SOON = {
  addresses: "My Addresses are coming soon",
  notifications: "Notifications are coming soon",
  report: "Report a Problem is coming soon",
  feedback: "Feedback is coming soon",
} as const;

/**
 * Account (Figma "Account", approved mockup "Account"): who's signed in, the
 * wallet card (tap to open Wallet), the settings rows and Logout. Figma's
 * Change Password row is left out; rows not built yet show "Soon" and say so
 * when tapped. A screen that just closed can leave a toast to show here.
 */
export default function AccountTab() {
  const { signOut } = useSession();
  const me = useMe();
  const wallet = useWallet();
  const toast = useToast();
  const { show } = toast;
  const requestCode = useRequestResetCode();
  const [codeSheet, setCodeSheet] = useState<{ resendAfter: number } | null>(
    null,
  );

  // Forgot Password: ask for a code (the row shows the loader), then the sheet.
  const forgotPassword = async () => {
    try {
      const { expiresInSeconds } = await requestCode.mutateAsync();
      setCodeSheet({ resendAfter: expiresInSeconds });
    } catch (caught) {
      show(getErrorMessage(caught));
    }
  };

  useFocusEffect(
    useCallback(() => {
      const notice = takeAccountNotice();
      if (notice) show(notice.message, notice.tone);
    }, [show]),
  );

  const soon = (message: string) => () => show(message, "info");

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
        onPress={() => router.push("/wallet")}
        onCopied={() => show(ACCOUNT_COPIED, "info", "copy")}
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-white">
      {me.isPending ? (
        <BrandLoader message="Loading your account…" />
      ) : me.isError ? (
        <ErrorState
          message={getErrorMessage(me.error)}
          onRetry={() => me.refetch()}
        />
      ) : (
        <ScrollView contentContainerClassName="gap-[30px] px-5 pb-8 pt-4">
          <View className="items-center gap-3.5">
            <View
              className="h-[68px] w-[92px] items-center justify-center overflow-hidden rounded-full bg-grey-25"
              style={{ borderCurve: "continuous" }}
            >
              {me.data.avatarUrl ? (
                <Image
                  source={{ uri: me.data.avatarUrl }}
                  style={{ width: "100%", height: "100%" }}
                  contentFit="cover"
                  accessibilityLabel="Your profile photo"
                  testID="account-avatar"
                />
              ) : (
                <Icon name="user-filled" size={40} color="grey-100" />
              )}
            </View>
            <View className="items-center gap-1">
              <Text
                variant="title"
                className="text-ink"
                numberOfLines={1}
                accessibilityRole="header"
              >
                {`${me.data.firstName} ${me.data.lastName}`}
              </Text>
              <Text
                variant="body-sm"
                weight="medium"
                className="text-grey-150"
                numberOfLines={1}
                testID="account-email"
              >
                {me.data.email}
              </Text>
            </View>
          </View>

          {walletPart}

          <View className="gap-[27px]">
            <SettingsSection title="Account">
              <SettingsRow
                icon="user-filled"
                label="Profile"
                onPress={() => router.push("/settings/profile")}
                testID="row-profile"
              />
              <SettingsRow
                icon="signpost"
                label="My Addresses"
                soon
                onPress={soon(COMING_SOON.addresses)}
                testID="row-addresses"
              />
              <SettingsRow
                icon="bell-filled"
                label="Notifications"
                switchValue={false}
                onPress={soon(COMING_SOON.notifications)}
                testID="row-notifications"
              />
            </SettingsSection>
            <SettingsSection title="Security">
              <SettingsRow
                icon="lock"
                label="Forgot Password"
                onPress={forgotPassword}
                loading={requestCode.isPending}
                testID="row-forgot-password"
              />
            </SettingsSection>
            <SettingsSection title="Help & Feedback">
              <SettingsRow
                icon="alert"
                label="Report a Problem"
                soon
                onPress={soon(COMING_SOON.report)}
                testID="row-report"
              />
              <SettingsRow
                icon="feedback"
                label="Feedback"
                soon
                onPress={soon(COMING_SOON.feedback)}
                testID="row-feedback"
              />
            </SettingsSection>
          </View>

          <View className="gap-4 pt-5">
            <Button
              label="Logout"
              loadingLabel="Logging out…"
              variant="danger-outline"
              icon="logout"
              onPress={signOut}
            />
          </View>
        </ScrollView>
      )}
      {codeSheet && me.data ? (
        <CodeSheet
          visible
          resendAfter={codeSheet.resendAfter}
          title="Verify it’s you"
          message={`Enter the 6-digit code we sent to ${maskPhone(me.data.phone)}`}
          verify={verifyResetCode}
          resend={() => requestCode.mutateAsync()}
          onClose={() => setCodeSheet(null)}
          onVerified={(resetToken) => {
            setCodeSheet(null);
            router.push({
              pathname: "/settings/new-password",
              params: { resetToken },
            });
          }}
        />
      ) : null}
      <Toast
        message={toast.toast.message}
        tone={toast.toast.tone}
        icon={toast.toast.icon}
        testID="toast"
      />
    </SafeAreaView>
  );
}
