import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { requestCode, verifyCode } from '@/features/auth/auth-api';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { AuthSwitchLink } from '@/features/auth/components/AuthSwitchLink';
import { CodeSheet } from '@/features/auth/components/CodeSheet';
import { COUNTRY, phoneError, toE164 } from '@/features/auth/rules';
import { useSignupDraft } from '@/features/auth/signup-draft';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';

/** Sign-up step 1 of 3 (Figma "Sign up to Shoppa"). */
export default function SignupPhone() {
  const { draft, update } = useSignupDraft();
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [buttonError, setButtonError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ phone: string; resendAfter: number } | null>(null);

  const e164 = toE164(phone);
  const fieldError = serverError ?? (touched && phone.trim() ? phoneError(phone) : null);
  // An expired sign-up pass sends the user back here with a note under the button.
  const notice = buttonError ?? draft.phoneNotice;

  const request = useMutation({ mutationFn: (value: string) => requestCode(value) });

  const onContinue = async () => {
    if (!e164) return;
    setServerError(null);
    setButtonError(null);
    update({ phoneNotice: null });
    try {
      const { expiresInSeconds } = await request.mutateAsync(e164);
      setSheet({ phone: e164, resendAfter: expiresInSeconds });
    } catch (error) {
      // A taken or rejected number belongs under the field; anything else under the button.
      if (error instanceof ApiError && (error.status === 409 || error.status === 400)) {
        setServerError(getErrorMessage(error));
      } else {
        setButtonError(getErrorMessage(error));
      }
    }
  };

  return (
    <AuthScreen
      step={1}
      title="Sign up to Shoppa"
      subtitle="Get someone to shop for you."
      footer={
        <>
          <Button
            label="Continue"
            loadingLabel="Sending code…"
            onPress={onContinue}
            disabled={!e164}
            error={notice}
            testID="phone-continue"
          />
          <AuthSwitchLink question="Already have an account?" action="Log in" href="/login" />
        </>
      }
    >
      <TextField
        label="Phone number"
        variant="phone"
        placeholder="enter number"
        countryCode={COUNTRY.dialCode}
        countryFlag={COUNTRY.flag}
        value={phone}
        onChangeText={(text) => {
          setPhone(text);
          setServerError(null);
          setButtonError(null);
        }}
        onBlur={() => setTouched(true)}
        onSubmitEditing={onContinue}
        returnKeyType="done"
        autoComplete="tel"
        error={fieldError}
        testID="phone-input"
      />

      {sheet ? (
        <CodeSheet
          visible
          resendAfter={sheet.resendAfter}
          verify={(code) => verifyCode(sheet.phone, code).then((res) => res.signupToken)}
          resend={() => requestCode(sheet.phone)}
          onClose={() => setSheet(null)}
          onVerified={(signupToken) => {
            update({ phone: sheet.phone, signupToken });
            setSheet(null);
            router.push('/signup/profile');
          }}
        />
      ) : null}
    </AuthScreen>
  );
}
