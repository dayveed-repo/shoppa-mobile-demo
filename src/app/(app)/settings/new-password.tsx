import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { leaveAccountNotice } from '@/features/account/account-notice';
import { useSetNewPassword } from '@/features/account/use-account';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { passwordError } from '@/features/auth/rules';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';

export const PASSWORD_CHANGED = 'Password changed. Other devices have been signed out.';
export const RESET_EXPIRED = 'Your code has expired. Tap Forgot Password to get a new one.';
export const PASSWORDS_DIFFER = 'Passwords don’t match';

/**
 * Set a new password (approved mockup "Set a new password"), opened from the
 * Forgot Password code sheet with the reset pass as a route param (never
 * stored). Both fields follow the sign-up password rules and must match;
 * the API checks the rules again. Success keeps this phone signed in with
 * its new tokens; an expired or used pass goes back to Account.
 */
export default function NewPasswordScreen() {
  const { resetToken } = useLocalSearchParams<{ resetToken?: string }>();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState({ password: false, confirm: false });
  const [buttonError, setButtonError] = useState<string | null>(null);
  const save = useSetNewPassword();

  if (!resetToken) return <Redirect href="/account" />;

  const passwordProblem = passwordError(password);
  const confirmProblem = confirm.trim() && confirm.trim() !== password.trim() ? PASSWORDS_DIFFER : null;
  const valid = !passwordProblem && Boolean(confirm.trim()) && !confirmProblem;

  const onSave = async () => {
    setButtonError(null);
    try {
      await save.mutateAsync({ resetToken, password });
      leaveAccountNotice(PASSWORD_CHANGED);
      router.back();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        leaveAccountNotice(RESET_EXPIRED, 'error');
        router.back();
        return;
      }
      setButtonError(getErrorMessage(caught));
    }
  };

  return (
    <AuthScreen
      title="Set a new password"
      subtitle="Your new password signs you in on this phone. Other devices will be signed out."
      footer={
        <Button
          label="Save new password"
          loadingLabel="Saving…"
          onPress={onSave}
          disabled={!valid}
          error={buttonError}
          testID="new-password-save"
        />
      }
    >
      <View className="gap-5">
        <TextField
          label="New password"
          variant="password"
          hint="8+ characters, 1 uppercase letter, 1 number"
          placeholder="••••••••"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setButtonError(null);
            // Live rules once the password is long enough to judge, like sign-up.
            if (text.trim().length >= 8) setTouched((current) => ({ ...current, password: true }));
          }}
          onBlur={() => setTouched((current) => ({ ...current, password: true }))}
          error={touched.password ? passwordProblem : null}
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!save.isPending}
          testID="new-password"
        />
        <TextField
          label="Confirm password"
          variant="password"
          placeholder="••••••••"
          value={confirm}
          onChangeText={(text) => {
            setConfirm(text);
            setButtonError(null);
          }}
          onBlur={() => setTouched((current) => ({ ...current, confirm: true }))}
          error={confirmProblem}
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!save.isPending}
          testID="new-password-confirm"
        />
      </View>
    </AuthScreen>
  );
}
