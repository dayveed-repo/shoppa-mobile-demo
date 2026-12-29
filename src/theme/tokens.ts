/**
 * Shoppa design tokens: the only source of colours, type, radii and motion.
 * Values come from the Figma file (see prompts/01-design-system.md). Tailwind
 * reads this file through tailwind.config.js, and JS code (Reanimated, SVG
 * fills) imports it directly, so both always use the same numbers.
 *
 * New tokens need the user's approval before they are added.
 */

export const colors = {
  primary: '#905FF8',
  'primary-soft': '#F7F3FF',
  'primary-muted': '#A881F9',
  /** "Get Offers" button on the Post tab (approved 2026-12-28). */
  'primary-deep': '#2B1559',
  /** Inactive labels and icons on the purple tab bar (approved 2026-12-28). */
  'primary-faint': '#DDCFFD',
  ink: '#333333',
  'ink-strong': '#1A1A1A',
  'grey-400': '#484848',
  'grey-300': '#767676',
  'grey-200': '#A3A3A3',
  'grey-150': '#BABABA',
  'grey-100': '#D1D1D1',
  'grey-50': '#E8E8E8',
  'grey-25': '#F5F5F5',
  white: '#FFFFFF',
  black: '#000000',
  success: '#00CC2C',
  danger: '#E63047',
  'danger-soft': '#FDECEE',
  /** Wrong-code outline on the code boxes (approved 2026-12-28). */
  'danger-border': '#FFB8B7',
  info: '#2189F9',
  /** "Add image" / "Change image" under the profile photo, as in Figma (approved 2026-12-28). */
  link: '#63ACFB',
  /** Unread dot in the Messages list and on the Messages tab, as in Figma (approved 2026-12-28). */
  unread: '#0065E0',
  /** Dim behind bottom sheets: #0B0120 at 28% (approved 2026-12-28). */
  overlay: '#0B012047',
} as const;

/**
 * Font families. React Native picks a weight by family name, so each weight is
 * its own family: use `font-sans-semibold`, never `font-semibold`.
 * Files are loaded in src/theme/fonts.ts.
 */
export const fontFamily = {
  sans: ['Onest_400Regular'],
  'sans-medium': ['Onest_500Medium'],
  'sans-semibold': ['Onest_600SemiBold'],
  'sans-bold': ['Onest_700Bold'],
  display: ['ClashGrotesk-Semibold'],
} as const;

type FontSize = [
  size: string,
  options: { lineHeight: string; letterSpacing: string },
];

/** Onest styles use -1.5% letter spacing; Clash Grotesk uses none. */
export const fontSize: Record<string, FontSize> = {
  display: ['24px', { lineHeight: '36px', letterSpacing: '0px' }],
  title: ['18px', { lineHeight: '25px', letterSpacing: '0px' }],
  heading: ['20px', { lineHeight: '28px', letterSpacing: '0px' }],
  'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0px' }],
  body: ['16px', { lineHeight: '25px', letterSpacing: '-0.24px' }],
  'body-sm': ['14px', { lineHeight: '22px', letterSpacing: '-0.21px' }],
  caption: ['12px', { lineHeight: '19px', letterSpacing: '-0.18px' }],
};

export const borderRadius = {
  none: '0px',
  sm: '6px',
  /** Code boxes (approved 2026-12-28). */
  md: '10px',
  lg: '14px',
  xl: '16px',
  /** Goal cards (approved 2026-12-28). */
  '2xl': '24px',
  full: '9999px',
} as const;

/** Milliseconds. */
export const motion = {
  /** Button press feedback. */
  fast: 150,
  /** One loop of the brand loader. */
  loop: 1400,
  /** Wait before showing the brand loader, so fast loads never flash it. */
  loaderDelay: 300,
} as const;
