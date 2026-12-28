import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderCardSvg } from './card';
import { renderFooterSvg } from './page-pieces';
import { GLASS, withLight } from './skin';

describe('the glass profile card and footer', () => {
  const metrics = createSampleMetrics();

  it('gives the profile card its own wallpaper and frosted panels', () => {
    for (const skin of [GLASS, withLight(GLASS)]) {
      const svg = renderCardSvg(metrics, { skin });
      expect(svg).toContain('id="glassWall"');
      expect(svg).toContain('url(#glassShine)');
      expect(svg).not.toContain('NaN');
    }
  });

  it('frosts the footer strip', () => {
    expect(renderFooterSvg(metrics, { skin: GLASS })).toContain('url(#glassShine)');
    expect(renderFooterSvg(metrics)).not.toContain('url(#glassShine)');
  });
});
