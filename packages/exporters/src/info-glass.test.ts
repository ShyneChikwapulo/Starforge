import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { INFO_CARD_IDS, renderInfoCardSvg } from './info-card';
import { CYBERPUNK, GLASS, withLight } from './skin';

const sample = createSampleMetrics();
const content = {
  techStack: [{ names: ['Python', 'C#', 'GitHub'] }],
  links: [{ label: 'GitHub', url: 'https://github.com/octocat' }],
  quote: { text: 'Small steps, honest data.', author: 'Me' },
};

describe.each(INFO_CARD_IDS)('the %s card in glass', (card) => {
  it('goes through the glass chrome and a frosted title bar, in both themes', () => {
    for (const skin of [GLASS, withLight(GLASS)]) {
      const svg = renderInfoCardSvg(sample, { card, skin, content, motion: 'still' });
      expect(svg).toContain('id="glassWall"');
      expect(svg).toContain('url(#glassShine)');
      expect(svg).not.toContain('class="pulse"');
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('@@');
    }
  });

  it('carries nothing of the glass chrome in cyberpunk', () => {
    const svg = renderInfoCardSvg(sample, { card, skin: CYBERPUNK, content, motion: 'still' });
    expect(svg).not.toContain('glassWall');
    expect(svg).not.toContain('glassShine');
  });

  it('is the same card on a stack as standing alone, for glass', () => {
    const alone = renderInfoCardSvg(sample, { card, skin: GLASS, content, motion: 'still' });
    const stacked = renderInfoCardSvg(sample, {
      card,
      skin: GLASS,
      content,
      motion: 'still',
      stack: 'none',
    });
    expect(stacked).toBe(alone);
  });
});

describe('the logos on the tech card', () => {
  const tech = (skin: typeof GLASS): string =>
    renderInfoCardSvg(sample, { card: 'tech', skin, content, motion: 'still' });
  const pearl = 'fill="#ffffff" fill-opacity="0.92"';

  it('sit on a pearl plate in dark glass, so a brand colour like the glass still reads', () => {
    expect(tech(GLASS)).toContain(pearl);
    expect(tech(GLASS)).toContain('#1b1f3b');
  });

  it('need no plate in light glass or in cyberpunk', () => {
    expect(tech(withLight(GLASS))).not.toContain(pearl);
    expect(tech(CYBERPUNK)).not.toContain(pearl);
  });
});
