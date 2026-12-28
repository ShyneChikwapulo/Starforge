import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderHeroSvg } from './hero';
import { GLASS, withLight } from './skin';

const PORTRAIT = 'data:image/png;base64,AAAA';

describe('the glass hero', () => {
  const metrics = createSampleMetrics();

  it('replaces the neon hero for a glass skin', () => {
    const svg = renderHeroSvg(metrics, { skin: GLASS });
    expect(svg).toContain('viewBox="0 0 1200 520"');
    expect(svg).toContain('id="glassWall"');
    expect(svg).not.toContain('NaN');
    expect(svg).not.toContain('undefined');
  });

  it('greys a portrait, and draws none without one', () => {
    const svg = renderHeroSvg(metrics, { skin: GLASS, portrait: PORTRAIT });
    expect(svg).toContain(`href="${PORTRAIT}"`);
    expect(svg).toContain('type="saturate" values="0"');
    expect(renderHeroSvg(metrics, { skin: GLASS })).not.toContain('<image');
  });

  it('has a light twin, and nothing that moves', () => {
    const svg = renderHeroSvg(metrics, { skin: withLight(GLASS), portrait: PORTRAIT });
    expect(svg).not.toContain('animation');
    expect(svg).not.toContain('<animate');
  });

  it('leaves the other skins alone', () => {
    expect(renderHeroSvg(metrics, { portrait: PORTRAIT })).toBe(renderHeroSvg(metrics));
  });
});
