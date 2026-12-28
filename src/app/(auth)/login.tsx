import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { InlineError } from '@/components/ui/InlineError';
import { TextField } from '@/components/ui/TextField';
import { login } from '@/features/auth/auth-api';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { AuthSwitchLink } from '@/features/auth/components/AuthSwitchLink';
import { COUNTRY, phoneError, toE164 } from '@/features/auth/rules';
import { useSession } from '@/features/auth/session-provider';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';

/** Wording from the approved mockup; the API's 401 never says which one is wrong. */
export const LOGIN_FAILED = 'That phone number and password don’t match. Check them and try again.';

/**
 * Log in (approved mockup, not in Figma): phone number and password, the
 * error box above the button, and a link back to Sign up. When the API ended
 * the session, its message shows here until the user starts typing. The
 * session keeps sign-up closed until they log in or tap Sign up, so the
 * router stays on Log in (clearing it earlier would jump back to sign-up).
 */
export default function Login() {
  const { signIn, endedMessage, clearEndedMessage } = useSession();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toSignup, setToSignup] = useState(false);
  const [noticeHidden, setNoticeHidden] = useState(false);

  // Sign-up opens again once the message is cleared, so go there after that render.
  useEffect(() => {
    if (toSignup && !endedMessage) router.replace('/signup/phone');
  }, [toSignup, endedMessage]);

  const shownError = error ?? (noticeHidden ? null : endedMessage);
  const dismissNotice = () => setNoticeHidden(true);

  const e164 = toE164(phone);
  const canSubmit = Boolean(e164) && password.trim().length > 0;

  const onLogIn = async () => {
    if (!e164 || !canSubmit) return;
    setError(null);
    dismissNotice();
    try {
      const auth = await login(e164, password);
      // The guard moves to Home once the session is saved.
      await signIn(auth);
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 401 ? LOGIN_FAILED : getErrorMessage(caught));
    }
  };

  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setError(null);
    dismissNotice();
  };

  return (
    <AuthScreen
      title="Log in to Shoppa"
      subtitle="Welcome back. Enter your phone number and password."
      footer={
        <>
          {shownError ? <InlineError message={shownError} testID="login-error" /> : null}
          <Button
            label="Log in"
            loadingLabel="Logging in…"
            onPress={onLogIn}
            disabled={!canSubmit}
            testID="login-submit"
          />
          <AuthSwitchLink
            question="Don’t have an account?"
            action="Sign up"
            href="/signup/phone"
            onPress={
              endedMessage
                ? () => {
                    clearEndedMessage();
                    setToSignup(true);
                  }
                : undefined
            }
          />
        </>
      }
    >
      <View className="gap-5">
        <TextField
          label="Phone number"
          variant="phone"
          placeholder="enter number"
          countryCode={COUNTRY.dialCode}
          countryFlag={COUNTRY.flag}
          value={phone}
          onChangeText={edit(setPhone)}
          onBlur={() => setPhoneTouched(true)}
          error={phoneTouched && phone.trim() ? phoneError(phone) : null}
          autoComplete="tel"
          textContentType="telephoneNumber"
          testID="login-phone"
        />
        <TextField
          label="Password"
          variant="password"
          placeholder="••••••••"
          value={password}
          onChangeText={edit(setPassword)}
          onSubmitEditing={onLogIn}
          returnKeyType="go"
          autoComplete="current-password"
          textContentType="password"
          testID="login-password"
        />
      </View>
    </AuthScreen>
  );
}
