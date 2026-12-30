import { useState, type Ref } from 'react';
import {
  Pressable,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { cn } from '@/lib/cn';
import { colors, fontSize } from '@/theme/tokens';

import { Icon } from './Icon';
import { Text } from './Text';

export type TextFieldVariant = 'text' | 'password' | 'phone';

export type TextFieldProps = Omit<TextInputProps, 'secureTextEntry' | 'style'> & {
  label: string;
  /** Small grey note at the right end of the label row, e.g. "8+ characters". */
  hint?: string;
  /** `danger` turns the hint red, e.g. a character counter at its limit. */
  hintTone?: 'muted' | 'danger';
  /** Grey box before the input, e.g. the currency sign "₦" (Figma budget field). */
  prefix?: string;
  /** Plain-language error shown under the field. */
  error?: string | null;
  variant?: TextFieldVariant;
  /** Phone variant: shown in the country box. Default Nigeria. */
  countryCode?: string;
  countryFlag?: string;
  /** Phone variant: opens a country picker when given. */
  onPressCountry?: () => void;
  /** Shown but not editable, with a lock at the right (e.g. the phone on Profile). */
  locked?: boolean;
  ref?: Ref<TextInputInstance>;
};

// TextInput takes size and letter spacing from tokens but no line height:
// iOS misaligns single-line input text when lineHeight is set.
const [inputSize, { letterSpacing }] = fontSize['body-sm'];
const inputStyle = {
  fontSize: parseFloat(inputSize),
  letterSpacing: parseFloat(letterSpacing),
  color: colors.ink,
};

/** Labelled 56 px field from the Figma Create Account screens. */
export function TextField({
  label,
  hint,
  hintTone = 'muted',
  prefix,
  error,
  variant = 'text',
  countryCode = '+234',
  countryFlag = '🇳🇬',
  onPressCountry,
  locked = false,
  onFocus,
  onBlur,
  editable: editableProp = true,
  multiline,
  ref,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const editable = editableProp && !locked;
  const isPassword = variant === 'password';
  const isPhone = variant === 'phone';

  return (
    <View className="gap-1.5 self-stretch">
      <View className="flex-row items-center justify-between gap-1.5">
        <Text variant="body-sm" weight="semibold">
          {label}
        </Text>
        {hint ? (
          <Text variant="caption" weight="medium" className={hintTone === 'danger' ? 'text-danger' : 'text-grey-200'}>
            {hint}
          </Text>
        ) : null}
      </View>

      <View
        className={cn(
          // Multi-line (Figma note field): 88 px tall, text from the top.
          multiline ? 'h-[88px] flex-row items-start' : 'h-14 flex-row items-center',
          'overflow-hidden rounded-lg border bg-grey-25',
          error ? 'border-danger' : focused ? 'border-primary' : 'border-grey-25',
          !editable && !locked && 'opacity-60',
        )}
      >
        {isPhone ? (
          <Pressable
            onPress={onPressCountry}
            disabled={!onPressCountry}
            accessibilityRole={onPressCountry ? 'button' : 'text'}
            accessibilityLabel={`Country code ${countryCode}`}
            className="h-full flex-row items-center gap-2 bg-grey-50 px-4"
          >
            <Text variant="body-sm" weight="semibold">
              {`${countryFlag} ${countryCode}`}
            </Text>
            <Icon name="chevron-bottom" size={16} />
          </Pressable>
        ) : null}

        {prefix ? (
          <View className="h-full w-[43px] items-center justify-center bg-grey-50">
            <Text variant="body-sm" weight="semibold">
              {prefix}
            </Text>
          </View>
        ) : null}

        <TextInput
          ref={ref}
          className={cn('font-sans-medium h-full flex-1 px-4', multiline && 'py-3.5')}
          style={multiline ? [inputStyle, { textAlignVertical: 'top' }] : inputStyle}
          multiline={multiline}
          placeholderTextColor={colors['grey-200']}
          selectionColor={colors.primary}
          accessibilityLabel={label}
          accessibilityHint={hint}
          aria-invalid={Boolean(error)}
          editable={editable}
          secureTextEntry={isPassword && hidden}
          autoCapitalize={isPassword || isPhone ? 'none' : inputProps.autoCapitalize}
          autoCorrect={isPassword || isPhone ? false : inputProps.autoCorrect}
          keyboardType={isPhone ? 'phone-pad' : inputProps.keyboardType}
          textContentType={isPhone ? 'telephoneNumber' : inputProps.textContentType}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...inputProps}
        />

        {locked ? (
          <View className="pr-4" testID={inputProps.testID ? `${inputProps.testID}-lock` : undefined}>
            <Icon name="lock" size={18} color="grey-200" />
          </View>
        ) : null}

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            className="pr-4"
          >
            <Icon name={hidden ? 'eye-off' : 'eye'} size={18} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text variant="caption" className="text-danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
