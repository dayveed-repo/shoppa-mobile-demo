import { SvgXml } from 'react-native-svg';

import { colors } from '@/theme/tokens';

import { icons, type IconName } from './icons.generated';

export type { IconName };

type ColorToken = keyof typeof colors;

export type IconProps = {
  name: IconName;
  /** Width and height in px. Default 24, the size used across the design. */
  size?: number;
  /** A colour token name. Default `ink`. */
  color?: ColorToken;
  /** Read out by screen readers. Leave out for decorative icons. */
  accessibilityLabel?: string;
  testID?: string;
};

/** Renders an icon exported from the Figma file (see assets/icons). */
export function Icon({ name, size = 24, color = 'ink', accessibilityLabel, testID }: IconProps) {
  return (
    <SvgXml
      xml={icons[name]}
      width={size}
      height={size}
      color={colors[color]}
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
    />
  );
}
