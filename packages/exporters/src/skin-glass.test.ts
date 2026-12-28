import { describe, expect, it } from 'vitest';
import { chromeLayer } from './chrome';
import { glassSurface } from './glass';
import {
  GLASS,
  MIN_LIGHT_CONTRAST,
  SKIN_NAMES,
  contrastRatio,
  resolveSkin,
  withBlend,
  withLight,
} from './skin';

/**
 * The brightest a frosted dark panel gets: the green glow under a little white. Text has to read
 * there, not only on the average panel.
 */
const DARK_PANEL = '#2f5f53';
/** A frosted light panel: the pastel wallpaper with white over it. */
const LIGHT_PANEL = '#effaf7';

describe('the glass skin', () => {
  it('is a named skin and marks itself as glass', () => {
    expect(SKIN_NAMES).toContain('glass');
    expect(resolveSkin('glass')).toBe(GLASS);
    expect(GLASS.glass).toBe(true);
    expect(GLASS.ornaments).toBe(false);
    expect(GLASS.glow).toBe(false);
    expect(GLASS.wordmark).toBe(false);
  });

  it('reads on a frosted dark panel', () => {
    const { text, muted, soft, accent, accent2 } = GLASS.colors;
    expect(contrastRatio(text, DARK_PANEL)).toBeGreaterThan(7);
    expect(contrastRatio(soft, DARK_PANEL)).toBeGreaterThan(6);
    expect(contrastRatio(muted, DARK_PANEL)).toBeGreaterThan(4.5);
    expect(contrastRatio(accent, DARK_PANEL)).toBeGreaterThan(4.5);
    expect(contrastRatio(accent2, DARK_PANEL)).toBeGreaterThan(4.5);
  });

  it('rounds its panels, more for larger ones', () => {
    const big = GLASS.shape(0, 0, 400, 200);
    const small = GLASS.shape(0, 0, 400, 30);
    expect(big).toContain('A22,22');
    expect(small).toContain('A15,15');
    expect(big).not.toContain('NaN');
  });
});

describe('the light twin of the glass skin', () => {
  const light = withLight(GLASS);

  it('is a light, glass skin with pastel panels and dark text', () => {
    expect(light.light).toBe(true);
    expect(light.glass).toBe(true);
    expect(light.colors.bg).toBe('#ffffff');
    expect(light.name).toBe('glass');
  });

  it('reads on a frosted light panel', () => {
    const { text, muted, soft, accent, accent2 } = light.colors;
    expect(contrastRatio(text, LIGHT_PANEL)).toBeGreaterThan(12);
    expect(contrastRatio(soft, LIGHT_PANEL)).toBeGreaterThan(7);
    expect(contrastRatio(muted, LIGHT_PANEL)).toBeGreaterThan(5);
    expect(contrastRatio(accent, LIGHT_PANEL)).toBeGreaterThan(MIN_LIGHT_CONTRAST);
    expect(contrastRatio(accent2, LIGHT_PANEL)).toBeGreaterThan(MIN_LIGHT_CONTRAST);
    expect(contrastRatio(accent, '#ffffff')).toBeGreaterThan(MIN_LIGHT_CONTRAST);
  });

  it('does not change the dark skin', () => {
    const before = JSON.stringify(GLASS.colors);
    withLight(GLASS);
    expect(JSON.stringify(GLASS.colors)).toBe(before);
    expect(GLASS.light).toBeUndefined();
  });
});

describe('the glass chrome', () => {
  it('draws a rounded wallpaper with glows, a border and a shadow, inset from the edge', () => {
    const svg = chromeLayer(1200, 400, 'none', GLASS);
    expect(svg).toContain('rx="28"');
    expect(svg).toContain('id="glassWall"');
    expect(svg).toContain('id="glassShadow"');
    expect(svg).toContain('id="glassClip"');
    expect(svg.match(/<circle/g)).toHaveLength(4);
    expect(svg).toContain('id="glassDots"');
    expect(svg).toContain('x="16" y="16" width="1168" height="368"');
  });

  it('ignores the stack position, and goes through the glass path even when blended', () => {
    const plain = chromeLayer(1200, 400, 'none', GLASS);
    expect(chromeLayer(1200, 400, 'both', GLASS)).toBe(plain);
    expect(chromeLayer(1200, 400, 'none', withBlend(GLASS))).toContain('id="glassWall"');
  });

  it('has a different, paler wallpaper for the light twin', () => {
    const dark = chromeLayer(1200, 400, 'none', GLASS);
    const light = chromeLayer(1200, 400, 'none', withLight(GLASS));
    expect(light).not.toBe(dark);
    expect(light).toContain('#eef8f5');
    expect(dark).not.toContain('#eef8f5');
  });

  it('defines the gradients that a glass surface uses', () => {
    for (const skin of [GLASS, withLight(GLASS)]) {
      const svg = chromeLayer(1200, 400, 'none', skin);
      for (const id of ['glassShine', 'glassBorder']) expect(svg).toContain(`id="${id}"`);
    }
  });
});

describe('glassSurface', () => {
  it('draws a fill, a shine and a border on one outline', () => {
    const svg = glassSurface(GLASS, 10, 20, 300, 100);
    const outlines = [...svg.matchAll(/d="([^"]+)"/g)].map((m) => m[1]);
    expect(outlines).toHaveLength(3);
    expect(new Set(outlines).size).toBe(1);
    expect(svg).toContain('url(#glassShine)');
    expect(svg).toContain('url(#glassBorder)');
  });

  it('is more opaque in the light twin, where white is the glass', () => {
    expect(glassSurface(withLight(GLASS), 0, 0, 100, 50)).toContain('fill-opacity="0.55"');
    expect(glassSurface(GLASS, 0, 0, 100, 50)).toContain('fill-opacity="0.07"');
  });
});
