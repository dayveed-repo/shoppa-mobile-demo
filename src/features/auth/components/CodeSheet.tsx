import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { OtpInput } from '@/components/ui/OtpInput';
import { Text } from '@/components/ui/Text';
import { Toast, useToast } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage } from '@/lib/errors';

import { requestCode, verifyCode } from '../auth-api';

export type CodeSheetProps = {
  visible: boolean;
  phone: string;
  /** Seconds before "Resend" appears (from the code request). */
  resendAfter: number;
  onClose: () => void;
  onVerified: (signupToken: string) => void;
};

const formatSeconds = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * "Verify your Phone Number" (Figma code sheet). Checks the code as soon as
 * the 6th digit is in. A wrong code turns the boxes red with the
 * "Incorrect Code" toast; the countdown turns into "Resend".
 */
export function CodeSheet({ visible, phone, resendAfter, onClose, onVerified }: CodeSheetProps) {
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(resendAfter);
  const { toast, show } = useToast();

  useEffect(() => {
    if (visible) {
      setCode('');
      setWrong(false);
      setSecondsLeft(resendAfter);
    }
  }, [visible, resendAfter]);

  useEffect(() => {
    if (!visible || secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [visible, secondsLeft]);

  const verify = useMutation({
    mutationFn: (value: string) => verifyCode(phone, value),
    retry: false,
    onSuccess: ({ signupToken }) => onVerified(signupToken),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        setWrong(true);
        show('Incorrect Code');
      } else {
        show(getErrorMessage(error));
      }
    },
  });

  const resend = useMutation({
    mutationFn: () => requestCode(phone),
    onSuccess: ({ expiresInSeconds }) => {
      setCode('');
      setWrong(false);
      setSecondsLeft(expiresInSeconds);
      show('We sent you a new code', 'info');
    },
    onError: (error) => show(getErrorMessage(error)),
  });

  const busy = verify.isPending || resend.isPending;

  return (
    <BottomSheet visible={visible} onClose={onClose} overlay={<Toast {...toast} testID="code-toast" />} testID="code-sheet">
      <View className="gap-[35px]">
        <View className="gap-1">
          <Text variant="display-sm" accessibilityRole="header">
            Verify your Phone Number
          </Text>
          <Text variant="body-sm" className="text-grey-200">
            Enter the OTP we sent to your phone number
          </Text>
        </View>

        <View className="gap-4">
          <OtpInput
            testID="code-input"
            value={code}
            onChange={(value) => {
              setCode(value);
              if (wrong) setWrong(false);
            }}
            onComplete={(value) => {
              if (!busy) verify.mutate(value);
            }}
            error={wrong}
            editable={!busy}
            autoFocus
          />

          {verify.isPending ? (
            <View className="flex-row items-center gap-2">
              <InlineLoader color="primary" />
              <Text variant="body" className="text-grey-200">
                Checking your code…
              </Text>
            </View>
          ) : secondsLeft > 0 ? (
            <Text variant="body" className="text-grey-200">
              {'Didn’t get the code? '}
              <Text variant="body" weight="semibold" className="text-primary" accessibilityLabel={`Resend in ${secondsLeft} seconds`}>
                {formatSeconds(secondsLeft)}
              </Text>
            </Text>
          ) : (
            <View className="flex-row items-center">
              <Text variant="body" className="text-grey-200">
                {'Didn’t get the code? '}
              </Text>
              <Pressable
                onPress={() => resend.mutate()}
                disabled={busy}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityState={{ disabled: busy, busy: resend.isPending }}
              >
                {resend.isPending ? (
                  <InlineLoader color="primary" />
                ) : (
                  <Text variant="body" weight="semibold" className="text-primary">
                    Resend
                  </Text>
                )}
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </BottomSheet>
  );
}
