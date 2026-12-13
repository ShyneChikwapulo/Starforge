import { createSampleMetrics, type Metrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderInfoCardSvg } from './info-card';
import { donutPath, radarRadius, radarValues, ringMax, ringValues } from './info-overview';
import { CYBERPUNK, withLight } from './skin';

const sample = createSampleMetrics();

describe('radarValues', () => {
  it('gives the five numbers in order, from the contributions and the repository list', () => {
    const axes = radarValues(sample);
    expect(axes.map((a) => a.key)).toEqual([
      'commits',
      'issues',
      'pullRequests',
      'reviews',
      'repos',
    ]);
    expect(axes[0]!.value).toBe(sample.contributions.commits);
    expect(axes[2]!.value).toBe(sample.contributions.pullRequests);
  });

  it('counts only repositories created in the window, and not forks', () => {
    const repo = sample.repositories[0]!;
    const make = (createdAt: string, isFork: boolean) => ({ ...repo, createdAt, isFork });
    const m: Metrics = {
      ...sample,
      window: { from: '2026-01-01', to: '2026-12-31' },
      repositories: [
        make('2026-03-01T00:00:00Z', false),
        make('2026-03-02T00:00:00Z', true),
        make('2025-12-31T23:59:59Z', false),
        make('2026-12-31T10:00:00Z', false),
        make('2027-01-01T00:00:00Z', false),
      ],
    };
    expect(radarValues(m)[4]!.value).toBe(2);
  });
});

describe('the log scale', () => {
  it('has an outermost ring that is a power of ten, at least 100, holding the biggest value', () => {
    expect(ringMax([0, 3, 40])).toBe(100);
    expect(ringMax([100])).toBe(100);
    expect(ringMax([101])).toBe(1000);
    expect(ringMax([879, 30])).toBe(1000);
    expect(ringMax([])).toBe(100);
  });

  it('draws a ring for each power of ten up to the outermost', () => {
    expect(ringValues(1000)).toEqual([1, 10, 100, 1000]);
  });

  it('puts nothing at the centre, the outermost ring at the edge, and more further out', () => {
    expect(radarRadius(0, 1000)).toBe(0);
    expect(radarRadius(1000, 1000)).toBeCloseTo(1, 9);
    expect(radarRadius(5000, 1000)).toBe(1);
    let previous = 0;
    for (const value of [1, 3, 10, 50, 100, 500, 1000]) {
      const radius = radarRadius(value, 1000);
      expect(radius).toBeGreaterThan(previous);
      previous = radius;
    }
  });
});

describe('donutPath', () => {
  it('draws a ring segment as one closed path', () => {
    const d = donutPath(100, 100, 50, 30, 0, 90);
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(d).not.toContain('NaN');
  });

  it('draws a whole ring, with a hole, for a full turn', () => {
    const d = donutPath(100, 100, 50, 30, 0, 360);
    expect((d.match(/M/g) ?? []).length).toBe(2);
    expect(d).not.toContain('NaN');
  });
});

describe('the overview card', () => {
  const render = (m: Metrics = sample, extra: object = {}): string =>
    renderInfoCardSvg(m, { card: 'overview', motion: 'still', ...extra });

  it('draws the donut, the radar and the numbers, with no NaN anywhere', () => {
    const svg = render();
    expect(svg).toContain('<polygon');
    expect(svg).toContain('<circle');
    expect(svg).not.toContain('NaN');
  });

  it('draws in each skin, and does not move', () => {
    expect(render(sample, { skin: CYBERPUNK })).toContain(CYBERPUNK.colors.accent);
    const light = withLight(CYBERPUNK);
    expect(render(sample, { skin: light })).toContain(light.colors.accent);
    expect(render(sample, { motion: 'full' })).not.toContain('<animate');
  });

  it('copes with no languages and with no activity at all', () => {
    const quiet: Metrics = {
      ...sample,
      languages: [],
      repositories: [],
      contributions: {
        ...sample.contributions,
        commits: 0,
        issues: 0,
        pullRequests: 0,
        reviews: 0,
        calendar: [],
      },
    };
    const svg = render(quiet);
    expect(svg).toContain('<svg');
    expect(svg).not.toContain('NaN');
  });

  it('draws a one-language profile as a whole ring', () => {
    const lang = sample.languages[0]!;
    const one: Metrics = { ...sample, languages: [{ ...lang, share: 1 }] };
    expect(render(one)).not.toContain('NaN');
  });
});
