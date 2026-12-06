import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderPresetCardSvg } from './preset-card';
import { CYBERPUNK, type Skin, withBlend, withLight } from './skin';

const metrics = createSampleMetrics();
const preset = { id: 'atom', name: 'Atom', caption: 'Arms: languages · Stars: repositories' };
const media = { href: 'data:image/png;base64,AAAA', width: 600, height: 600 };
const draw = (skin: Skin): string => renderPresetCardSvg(metrics, { preset, media, skin });

describe("the preset card's window", () => {
  it('has scanlines and a vignette on a dark page', () => {
    const svg = draw(withBlend(CYBERPUNK));
    expect(svg).toContain('url(#scan)');
    expect(svg).toContain('url(#vignette)');
  });

  it('has neither on a white page, where black overlays would turn it grey', () => {
    const svg = draw(withLight(CYBERPUNK));
    for (const absent of ['url(#scan)', 'url(#vignette)', 'id="scan"', 'id="vignette"']) {
      expect(svg).not.toContain(absent);
    }
  });

  it('is still framed on a white page', () => {
    const svg = draw(withLight(CYBERPUNK));
    expect(svg).toContain('clip-path="url(#win)"');
    expect(svg).toContain('class="live"');
    expect(svg).toContain(media.href);
  });
});
