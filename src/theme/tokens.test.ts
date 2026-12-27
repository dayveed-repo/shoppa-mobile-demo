import { borderRadius, colors, fontFamily, fontSize, motion } from './tokens';
import { fontFiles } from './fonts';

describe('design tokens', () => {
  it('keeps the Figma brand colours', () => {
    expect(colors.primary).toBe('#905FF8');
    expect(colors.ink).toBe('#333333');
    expect(colors.danger).toBe('#E63047');
  });

  it('uses valid 6-digit hex values for every colour', () => {
    for (const value of Object.values(colors)) {
      expect(value).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('loads a font file for every font family token', () => {
    const loaded = Object.keys(fontFiles);
    for (const [family] of Object.values(fontFamily)) {
      expect(loaded).toContain(family);
    }
  });

  it('gives every type style a size, line height and letter spacing', () => {
    for (const [size, { lineHeight, letterSpacing }] of Object.values(fontSize)) {
      expect(size).toMatch(/^\d+px$/);
      expect(lineHeight).toMatch(/^\d+px$/);
      expect(letterSpacing).toMatch(/^-?[\d.]+px$/);
    }
  });

  it('keeps pill radius and approved motion timings', () => {
    expect(borderRadius.full).toBe('9999px');
    expect(motion.fast).toBe(150);
    expect(motion.loop).toBe(1400);
  });
});
