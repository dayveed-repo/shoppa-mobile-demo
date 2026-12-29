import { borderRadius, colors, fontFamily, fontSize, motion } from './tokens';
import { fontFiles } from './fonts';

describe('design tokens', () => {
  it('keeps the Figma brand colours', () => {
    expect(colors.primary).toBe('#905FF8');
    expect(colors.ink).toBe('#333333');
    expect(colors.danger).toBe('#E63047');
  });

  it('uses valid hex values for every colour (8 digits only for see-through ones)', () => {
    for (const value of Object.values(colors)) {
      expect(value).toMatch(/^#[0-9A-F]{6}([0-9A-F]{2})?$/);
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

  it('has the tokens approved for auth (2026-12-28)', () => {
    expect(colors.overlay).toBe('#0B012047');
    expect(colors['danger-border']).toBe('#FFB8B7');
    expect(borderRadius.md).toBe('10px');
  });

  it('has the unread blue approved for chat (2026-12-28)', () => {
    expect(colors.unread).toBe('#0065E0');
  });

  it('keeps pill radius and approved motion timings', () => {
    expect(borderRadius.full).toBe('9999px');
    expect(motion.fast).toBe(150);
    expect(motion.loop).toBe(1400);
  });
});
