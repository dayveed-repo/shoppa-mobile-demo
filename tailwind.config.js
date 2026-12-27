// Tokens live in src/theme/tokens.ts. Tailwind's default palette, font sizes
// and radii are replaced so only Shoppa tokens exist; the default 4 px spacing
// scale is kept (the design's spacing all sits on it).
const { colors, fontFamily, fontSize, borderRadius } = require('./src/theme/tokens.ts');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    colors: { transparent: 'transparent', current: 'currentColor', ...colors },
    fontFamily,
    fontSize,
    borderRadius,
    extend: {},
  },
  plugins: [],
};
