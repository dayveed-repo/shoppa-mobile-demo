import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { register } from '@/features/auth/auth-api';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { GoalCard } from '@/features/auth/components/GoalCard';
import { useSession } from '@/features/auth/session-provider';
import { useSignupDraft } from '@/features/auth/signup-draft';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';

/**
 * Sign-up step 3 of 3 (Figma main goal). "Buy stuff" is chosen and locked;
 * "Earn Money" is shown as coming soon (approved mockup). Continue creates
 * the account, with the photo if one was chosen.
 */
export default function SignupGoal() {
  const { draft, update } = useSignupDraft();
  const { signIn } = useSession();
  const [error, setError] = useState<string | null>(null);

  const onContinue = async () => {
    if (!draft.signupToken) {
      router.dismissTo('/signup/phone');
      return;
    }
    setError(null);
    try {
      const auth = await register({
        signupToken: draft.signupToken,
        firstName: draft.firstName,
        lastName: draft.lastName,
        email: draft.email,
        password: draft.password,
        avatar: draft.avatar,
      });
      // The guard moves to the signed-in screens, which open on Welcome.
      await signIn(auth, { newAccount: true });
    } catch (caught) {
      const fields = getFieldErrors(caught);
      if (caught instanceof ApiError && caught.status === 409 && fields.email) {
        // Email taken: back to the profile step with the message under Email.
        update({ emailError: fields.email });
        router.back();
        return;
      }
      if (caught instanceof ApiError && caught.status === 401) {
        // The 30-minute sign-up pass ran out: verify the number again.
        update({ signupToken: null, phoneNotice: getErrorMessage(caught) });
        router.dismissTo('/signup/phone');
        return;
      }
      setError(getErrorMessage(caught));
    }
  };

  return (
    <AuthScreen
      step={3}
      title="What is your main goal on Shoppa?"
      footer={
        <Button
          label="Continue"
          loadingLabel="Creating your account…"
          onPress={onContinue}
          error={error}
          testID="goal-continue"
        />
      }
    >
      <View className="gap-3.5" accessibilityRole="radiogroup" accessibilityLabel="Main goal">
        <GoalCard label="Buy stuff" icon="bag-filled" selected testID="goal-buy" />
        <GoalCard label="Earn Money" icon="money-hand" disabled note="Coming soon" testID="goal-earn" />
      </View>
    </AuthScreen>
  );
}
