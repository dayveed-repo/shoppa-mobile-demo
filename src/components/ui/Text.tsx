import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { cn } from '@/lib/cn';

/** Type styles from the Figma file (see src/theme/tokens.ts). */
export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body-lg'
  | 'body'
  | 'body-sm'
  | 'caption';

/** Onest weights. Display and title always use Clash Grotesk Semibold. */
export type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold';

const variantClass: Record<TextVariant, string> = {
  display: 'font-display text-display',
  title: 'font-display text-title',
  heading: 'text-heading',
  'body-lg': 'text-body-lg',
  body: 'text-body',
  'body-sm': 'text-body-sm',
  caption: 'text-caption',
};

const defaultWeight: Record<TextVariant, TextWeight | null> = {
  display: null,
  title: null,
  heading: 'bold',
  'body-lg': 'semibold',
  body: 'regular',
  'body-sm': 'regular',
  caption: 'medium',
};

const weightClass: Record<TextWeight, string> = {
  regular: 'font-sans',
  medium: 'font-sans-medium',
  semibold: 'font-sans-semibold',
  bold: 'font-sans-bold',
};

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  /** Ignored for `display` and `title`. */
  weight?: TextWeight;
  /** Extra classes, e.g. a colour token (`text-grey-300`) or margins. Default colour is `ink`. */
  className?: string;
};

export function Text({ variant = 'body', weight, className, ...props }: TextProps) {
  const fixedFont = defaultWeight[variant] === null;
  const resolvedWeight = weight ?? defaultWeight[variant];
  return (
    <RNText
      className={cn(
        'text-ink',
        variantClass[variant],
        !fixedFont && resolvedWeight ? weightClass[resolvedWeight] : null,
        className,
      )}
      {...props}
    />
  );
}
