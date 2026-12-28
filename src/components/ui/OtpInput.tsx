import { useRef, useState } from 'react';
import { Pressable, TextInput, View, type TextInputInstance } from 'react-native';

import { cn } from '@/lib/cn';

import { Text } from './Text';

export type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  /** Called once all boxes are filled. */
  onComplete?: (code: string) => void;
  length?: number;
  /** Wrong code: every box gets the red outline. */
  error?: boolean;
  autoFocus?: boolean;
  editable?: boolean;
  testID?: string;
};

/**
 * The 6 code boxes from the Figma "Code Input". One hidden field takes the
 * typing, so pasting and the phone's code autofill fill every box at once.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  error = false,
  autoFocus = false,
  editable = true,
  testID,
}: OtpInputProps) {
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <Pressable onPress={() => input.current?.focus()} accessible={false} className="self-stretch">
      <View className="flex-row gap-2">
        {Array.from({ length }, (_, index) => {
          const digit = value[index] ?? '';
          return (
            <View
              key={index}
              testID={testID ? `${testID}-box-${index + 1}` : undefined}
              className={cn(
                'h-14 flex-1 items-center justify-center rounded-md bg-grey-25',
                error
                  ? 'border-2 border-danger-border'
                  : focused && index === active
                    ? 'border border-primary'
                    : 'border border-grey-25',
              )}
            >
              <Text variant="body-lg" weight="semibold">
                {digit}
              </Text>
            </View>
          );
        })}
      </View>

      <TextInput
        ref={input}
        testID={testID}
        value={value}
        onChangeText={(text) => {
          const code = text.replace(/\D/g, '').slice(0, length);
          onChange(code);
          if (code.length === length) onComplete?.(code);
        }}
        maxLength={length}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus={autoFocus}
        editable={editable}
        caretHidden
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={`Verification code, ${length} digits`}
        aria-invalid={error}
        // Invisible but focusable, covering the boxes so a tap lands on it.
        className="absolute inset-0 opacity-0"
      />
    </Pressable>
  );
}
