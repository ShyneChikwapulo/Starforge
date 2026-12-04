import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { chromeLayer, type Cap } from './chrome';
import { renderHeroSvg } from './hero';
import { renderInfoCardSvg } from './info-card';
import { renderFooterSvg, renderSectionSvg } from './page-pieces';
import { renderPresetCardSvg } from './preset-card';
import { CYBERPUNK, SUNSET, createDefaultSkin, resolveSkin, withBlend } from './skin';

const base = createSampleMetrics();
const GROUND = '#0d1117';
const CAPS: Cap[] = ['top', 'bottom', 'both', 'none'];
const preset = { id: 'atom', name: 'Atom', caption: 'Arms: languages · Stars: repositories' };
const media = { href: 'data:image/webp;base64,AAAA', width: 1280, height: 720 };

/** The opacity of the first and last stop of the vertical fade, or null when there is no fade. */
const fadeOf = (svg: string): number[] | null => {
  const found = /<linearGradient id="blendFadeV"[^>]*>([\s\S]*?)<\/linearGradient>/.exec(svg);
  if (!found) return null;
  return [...found[1]!.matchAll(/stop-opacity="([\d.]+)"/g)].map((match) => Number(match[1]));
};

/** The chrome without its definitions and group wrappers, to compare what it draws. */
const body = (svg: string): string =>
  svg.replace(/<defs>[\s\S]*?<\/defs>\n?/, '').replace(/<\/?g[^>]*>\n?/g, '');

describe('withBlend', () => {
  it("puts the skin on GitHub's dark ground and changes nothing else", () => {
    const blended = withBlend(CYBERPUNK);
    expect(blended.blend).toBe(true);
    expect(blended.colors.bg).toBe(GROUND);
    expect({ ...blended.colors, bg: CYBERPUNK.colors.bg }).toEqual(CYBERPUNK.colors);
    expect(blended.ornaments).toBe(CYBERPUNK.ornaments);
    expect(blended.glow).toBe(CYBERPUNK.glow);
  });

  it('leaves the original skin alone', () => {
    withBlend(CYBERPUNK);
    expect(CYBERPUNK.blend).toBeUndefined();
    expect(CYBERPUNK.colors.bg).not.toBe(GROUND);
    expect(resolveSkin('sunset')).toBe(SUNSET);
  });
});

describe('the open page chrome', () => {
  const skins = {
    cyberpunk: withBlend(CYBERPUNK),
    sunset: withBlend(SUNSET),
    default: withBlend(createDefaultSkin()),
  };

  it.each(Object.entries(skins))(
    'draws only a ground and a haze for %s: no rails, caps or pulses',
    (_, skin) => {
      const svg = chromeLayer(1200, 120, 'both', skin);
      expect(svg).toContain(`fill="${GROUND}"`);
      expect(svg).not.toContain('stroke-width');
      expect(svg).not.toContain('rail-pulse');
      expect(svg).not.toContain('<style>');
      expect(svg).not.toContain('filter=');
    },
  );

  it.each(Object.entries(skins))(
    'draws the same whatever the cap, apart from its fade, so pieces join in any order (%s)',
    (_, skin) => {
      const none = body(chromeLayer(1200, 600, 'none', skin));
      for (const cap of CAPS) expect(body(chromeLayer(1200, 600, cap, skin))).toBe(none);
    },
  );

  it('fades the haze at the outer edges of a stack and nowhere else', () => {
    const skin = withBlend(CYBERPUNK);
    expect(fadeOf(chromeLayer(1200, 600, 'none', skin))).toBeNull();
    expect(fadeOf(chromeLayer(1200, 600, 'top', skin))).toEqual([0, 1]);
    expect(fadeOf(chromeLayer(1200, 600, 'bottom', skin))).toEqual([1, 0]);
    expect(fadeOf(chromeLayer(1200, 600, 'both', skin))).toEqual([0, 0]);
  });

  it('keeps the fade valid in a short piece', () => {
    const svg = chromeLayer(1200, 60, 'both', withBlend(CYBERPUNK));
    expect(svg).not.toContain('NaN');
    const offsets = [...svg.matchAll(/<stop offset="([\d.]+)"/g)].map((m) => Number(m[1]));
    for (const offset of offsets) {
      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset).toBeLessThanOrEqual(1);
    }
  });

  it('fades its glow to nothing at the very side edge, so it never ends in a line', () => {
    const svg = chromeLayer(1200, 120, 'none', withBlend(CYBERPUNK));
    expect(svg).toMatch(
      /<linearGradient id="blendL"[^>]*><stop offset="0"[^>]*stop-opacity="0"\/>/,
    );
    expect(svg).toMatch(
      /<linearGradient id="blendR"[^>]*><stop offset="0"[^>]*stop-opacity="0"\/>/,
    );
  });

  it('has no glow and so no fade for a skin without one', () => {
    const svg = chromeLayer(1200, 120, 'both', withBlend(SUNSET));
    expect(svg).not.toContain('blendL');
    expect(svg).not.toContain('blendFade');
  });
});

describe('pieces on the open ground', () => {
  const skin = withBlend(CYBERPUNK);
  const pieces = (): Record<string, string> => ({
    hero: renderHeroSvg(base, { skin, stack: 'top' }),
    heroStandalone: renderHeroSvg(base, { skin }),
    preset: renderPresetCardSvg(base, { preset, media, skin, stack: 'none' }),
    presetStandalone: renderPresetCardSvg(base, { preset, media, skin }),
    languages: renderInfoCardSvg(base, { card: 'languages', skin, stack: 'none' }),
    languagesStandalone: renderInfoCardSvg(base, { card: 'languages', skin }),
    divider: renderSectionSvg('Your year', { skin }),
    footer: renderFooterSvg(base, { skin }),
  });

  it('are drawn on GitHub dark, with nothing of the old ground', () => {
    for (const [name, svg] of Object.entries(pieces())) {
      expect(svg, name).toContain(GROUND);
      expect(svg, name).not.toContain(CYBERPUNK.colors.bg);
    }
  });

  it('have no rails and no pulsing bars, stacked or standalone', () => {
    for (const [name, svg] of Object.entries(pieces())) {
      expect(svg, name).not.toContain('rail-pulse');
      expect(svg, name).not.toContain('class="pulse" x="92" y="9"');
    }
  });

  it('have no outer frame, and no corner mark on the standalone hero', () => {
    const { heroStandalone, presetStandalone, languagesStandalone } = pieces();
    const frame = /<path d="M56,12 H1188[^>]*fill="none"[^>]*stroke-width="1.6"/;
    expect(heroStandalone).not.toContain('M36,70 L36,176 L66,176');
    expect(heroStandalone).not.toMatch(frame);
    expect(presetStandalone).not.toMatch(frame);
    expect(languagesStandalone).not.toMatch(frame);
  });

  it('keep their thin inner lines', () => {
    const { languages } = pieces();
    expect(languages).toContain('stroke-dasharray="5 5"');
    expect(languages).toContain('stroke-width="1.4"');
  });

  it('fade at the outer edges of a page: the hero on top, the footer at the bottom, a lone piece at both', () => {
    const all = pieces();
    expect(fadeOf(all.hero!)).toEqual([0, 1]);
    expect(fadeOf(all.footer!)).toEqual([1, 0]);
    expect(fadeOf(all.languages!)).toBeNull();
    expect(fadeOf(all.preset!)).toBeNull();
    expect(fadeOf(all.divider!)).toBeNull();
    expect(fadeOf(all.heroStandalone!)).toEqual([0, 0]);
    expect(fadeOf(all.presetStandalone!)).toEqual([0, 0]);
    expect(fadeOf(all.languagesStandalone!)).toEqual([0, 0]);
  });

  it('are the same height as without blend, so a page keeps its rhythm', () => {
    const open = renderInfoCardSvg(base, { card: 'languages', skin, stack: 'none' });
    const closed = renderInfoCardSvg(base, { card: 'languages', stack: 'none' });
    const height = (svg: string): string => /viewBox="0 0 1200 (\d+)"/.exec(svg)![1]!;
    expect(height(open)).toBe(height(closed));
  });
});

describe('without blend', () => {
  it('draws the rails and the old ground as before', () => {
    const svg = chromeLayer(1200, 120, 'none', CYBERPUNK);
    expect(svg).toContain('stroke-width');
    expect(svg).toContain(CYBERPUNK.colors.bg);
    expect(svg).not.toContain('blendL');
  });
});
