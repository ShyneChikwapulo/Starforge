import { describe, expect, it } from 'vitest';
import {
  CYBERPUNK,
  LIGHT_GROUND,
  MIN_LIGHT_CONTRAST,
  contrastRatio,
  createDefaultSkin,
  darkenForWhite,
  withBlend,
  withLight,
} from './skin';

const skins = { cyberpunk: CYBERPUNK, default: createDefaultSkin() };

describe('withLight', () => {
  it.each(Object.entries(skins))('reads on white: %s', (_, skin) => {
    const { colors } = withLight(skin);
    expect(colors.bg).toBe(LIGHT_GROUND);
    expect(contrastRatio(colors.text, LIGHT_GROUND)).toBeGreaterThan(12);
    expect(contrastRatio(colors.muted, LIGHT_GROUND)).toBeGreaterThan(5);
    expect(contrastRatio(colors.soft, LIGHT_GROUND)).toBeGreaterThan(7);
    expect(contrastRatio(colors.accent, LIGHT_GROUND)).toBeGreaterThan(MIN_LIGHT_CONTRAST);
    expect(contrastRatio(colors.accent2, LIGHT_GROUND)).toBeGreaterThan(MIN_LIGHT_CONTRAST);
  });

  it.each(Object.entries(skins))('is a blended light twin without glow: %s', (_, skin) => {
    const light = withLight(skin);
    expect(light.light).toBe(true);
    expect(light.blend).toBe(true);
    expect(light.glow).toBe(false);
  });

  it('uses purple for cyberpunk and green for default', () => {
    expect(withLight(CYBERPUNK).colors.accent).toBe('#8250df');
    expect(withLight(createDefaultSkin()).colors.accent).toBe('#1a7f37');
  });

  it('drops the dark title and label so they follow the accent', () => {
    expect(createDefaultSkin().colors.title).toBeDefined();
    const { colors } = withLight(createDefaultSkin());
    expect(colors.title).toBeUndefined();
    expect(colors.label).toBeUndefined();
  });

  it('keeps flat lines and tracks light, and tinted ones tinted', () => {
    const flat = withLight(createDefaultSkin());
    expect(flat.lines).toBe('#d0d7de');
    expect(flat.tracks).toBe('#d8dee4');
    const tinted = withLight(CYBERPUNK);
    expect(tinted.lines).toBe('accent');
    expect(tinted.tracks).toBe('accent');
  });

  it("keeps the skin's own shape, chips, ornaments and wordmark", () => {
    for (const skin of Object.values(skins)) {
      const light = withLight(skin);
      expect(light.shape).toBe(skin.shape);
      expect(light.chips).toBe(skin.chips);
      expect(light.ornaments).toBe(skin.ornaments);
      expect(light.wordmark).toBe(skin.wordmark);
    }
  });

  it('does not change the original skin', () => {
    const before = structuredClone(CYBERPUNK.colors);
    withLight(CYBERPUNK);
    expect(CYBERPUNK.colors).toEqual(before);
    expect(CYBERPUNK.light).toBeUndefined();
    expect(CYBERPUNK.blend).toBeUndefined();
  });

  it('gives the same twin for a blended skin as for the plain one', () => {
    expect(withLight(withBlend(CYBERPUNK))).toEqual(withLight(CYBERPUNK));
  });

  it('darkens a pale chosen accent until it reads, and keeps a dark one', () => {
    const pale = withLight(createDefaultSkin('#ffff66')).colors.accent;
    expect(pale).not.toBe('#ffff66');
    expect(contrastRatio(pale, LIGHT_GROUND)).toBeGreaterThanOrEqual(MIN_LIGHT_CONTRAST);
    expect(withLight(createDefaultSkin('#0b3d91')).colors.accent).toBe('#0b3d91');
  });

  it('treats the default accent as no choice at all', () => {
    expect(withLight(createDefaultSkin('#3FB950')).colors.accent).toBe('#1a7f37');
  });
});

describe('darkenForWhite', () => {
  it('leaves a readable colour alone', () => {
    expect(darkenForWhite('#1a7f37')).toBe('#1a7f37');
  });

  it('steps a pale colour down, never brighter, until it reads', () => {
    const result = darkenForWhite('#f5e663');
    expect(contrastRatio(result, LIGHT_GROUND)).toBeGreaterThanOrEqual(MIN_LIGHT_CONTRAST);
    for (const at of [1, 3, 5]) {
      expect(parseInt(result.slice(at, at + 2), 16)).toBeLessThanOrEqual(
        parseInt('#f5e663'.slice(at, at + 2), 16),
      );
    }
  });
});
