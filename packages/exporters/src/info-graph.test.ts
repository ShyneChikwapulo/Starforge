import { createSampleMetrics, type Metrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderInfoCardSvg } from './info-card';
import {
  barPixels,
  centerOf,
  drawOrder,
  flagBaseline,
  flagLabel,
  mixHex,
  peakOf,
  shadeHex,
  type IsoGrid,
} from './info-graph';
import { layoutHeatmap } from './info-heatmap';
import { CYBERPUNK, withLight } from './skin';

const sample = createSampleMetrics();
const calendar = sample.contributions.calendar;
const grid: IsoGrid = { pitch: 17, half: 15, ox: 300, oy: 200 };
const polygons = (svg: string): number => (svg.match(/<polygon/g) ?? []).length;
const active = calendar.filter((day) => day.count > 0).length;

describe('centerOf', () => {
  it('steps down and to the right for a week, and down and to the left for a weekday', () => {
    const a = centerOf(grid, 0, 0);
    const week = centerOf(grid, 1, 0);
    const day = centerOf(grid, 0, 1);
    expect(week.x - a.x).toBeCloseTo(17, 6);
    expect(week.y - a.y).toBeCloseTo(17 * Math.tan(Math.PI / 6), 6);
    expect(day.x - a.x).toBeCloseTo(-17, 6);
    expect(day.y - a.y).toBeCloseTo(17 * Math.tan(Math.PI / 6), 6);
  });
});

describe('barPixels', () => {
  it('has no bar for a quiet day', () => {
    expect(barPixels(0, 100, 17)).toBe(0);
    expect(barPixels(5, 0, 17)).toBe(0);
  });

  it('gives the busiest day the tallest bar and every active day a visible one', () => {
    expect(barPixels(274, 274, 17)).toBeCloseTo(17 * 5.4, 6);
    expect(barPixels(1, 100000, 17)).toBeGreaterThan(17 * 0.4 - 1e-9);
  });

  it('grows with the day, and follows a logarithm so a huge day does not flatten the rest', () => {
    let previous = 0;
    for (const count of [1, 2, 5, 20, 100, 274]) {
      const height = barPixels(count, 274, 17);
      expect(height).toBeGreaterThan(previous);
      previous = height;
    }
    expect(barPixels(3, 300, 17)).toBeGreaterThan((17 * 5.4) / 4);
  });
});

describe('drawOrder and peakOf', () => {
  const { cells } = layoutHeatmap(calendar);

  it('draws back to front', () => {
    const order = drawOrder(cells);
    for (let i = 1; i < order.length; i++) {
      expect(order[i]!.col + order[i]!.row).toBeGreaterThanOrEqual(
        order[i - 1]!.col + order[i - 1]!.row,
      );
    }
    expect(order).toHaveLength(cells.length);
  });

  it('finds the latest busiest day', () => {
    const peak = peakOf(cells)!;
    const max = Math.max(...cells.map((c) => c.count));
    expect(peak.count).toBe(max);
    expect(cells.filter((c) => c.count === max).at(-1)).toBe(peak);
  });

  it('has no peak when nothing happened', () => {
    expect(peakOf(cells.map((cell) => ({ ...cell, count: 0 })))).toBeUndefined();
  });

  it('writes the flag as a date and a count in plain capitals', () => {
    const cell = { col: 0, row: 0, level: 4, date: '2026-10-12', count: 274 };
    expect(flagLabel(cell)).toBe('OCT 12: 274');
  });
});

describe('colours', () => {
  it('mixes and shades', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#102030', '#102030', 0.7)).toBe('#102030');
    expect(shadeHex('#ffffff', 0.5)).toBe('#808080');
    expect(shadeHex('#102030', 1)).toBe('#102030');
  });
});

describe('the graph card', () => {
  it('draws three faces for every active day', () => {
    const svg = renderInfoCardSvg(sample, { card: 'graph', motion: 'still' });
    expect(polygons(svg)).toBe(3 * active);
  });

  it('grows the bars once and then stands still', () => {
    const svg = renderInfoCardSvg(sample, { card: 'graph', motion: 'full' });
    expect(svg).toContain('<animateTransform');
    expect(svg).toContain('repeatCount="1"');
    expect(svg).toContain('fill="freeze"');
    expect(svg).not.toContain('indefinite');
  });

  it('needs no animation to be the finished picture', () => {
    const svg = renderInfoCardSvg(sample, { card: 'graph', motion: 'full' });
    expect(svg).not.toMatch(/ transform="scale/);
    const still = renderInfoCardSvg(sample, { card: 'graph', motion: 'still' });
    expect(still).not.toContain('<animate');
    expect(polygons(still)).toBe(polygons(svg));
  });

  it('grows in calm mode too, since it only plays once', () => {
    expect(renderInfoCardSvg(sample, { card: 'graph', motion: 'calm' })).toContain(
      '<animateTransform',
    );
  });

  it('draws in the light twin of a skin, in purple on white', () => {
    const light = renderInfoCardSvg(sample, {
      card: 'graph',
      skin: withLight(CYBERPUNK),
      motion: 'still',
    });
    expect(light).toContain('#8250df');
    expect(light).not.toContain(CYBERPUNK.colors.accent);
    const dark = renderInfoCardSvg(sample, { card: 'graph', skin: CYBERPUNK, motion: 'still' });
    expect(dark).toContain(CYBERPUNK.colors.accent);
  });

  it('is deterministic', () => {
    const a = renderInfoCardSvg(sample, { card: 'graph', motion: 'still' });
    expect(renderInfoCardSvg(sample, { card: 'graph', motion: 'still' })).toBe(a);
  });

  it('copes with a year with no activity', () => {
    const quiet: Metrics = {
      ...sample,
      contributions: {
        ...sample.contributions,
        calendar: calendar.map((day) => ({ ...day, count: 0 })),
      },
    };
    const svg = renderInfoCardSvg(quiet, { card: 'graph' });
    expect(polygons(svg)).toBe(0);
  });

  it('copes with no calendar at all', () => {
    const empty: Metrics = { ...sample, contributions: { ...sample.contributions, calendar: [] } };
    const svg = renderInfoCardSvg(empty, { card: 'graph' });
    expect(polygons(svg)).toBe(0);
    expect(svg).toContain('<svg');
  });
});

describe('flagBaseline', () => {
  const near: IsoGrid = { pitch: 17, half: 15, ox: 300, oy: 200 };
  const peak = { col: 10, row: 3, level: 4, date: '2026-10-12', count: 100 };
  const span = { start: 427, end: 507 };
  const alone = flagBaseline(near, [peak], 100, peak, span, 0);

  it('stands above the peak bar itself', () => {
    const c = centerOf(near, peak.col, peak.row);
    expect(alone).toBeLessThan(c.y - barPixels(100, 100, 17));
  });

  it('is lifted by a tall bar behind the label, and not by one beside it', () => {
    const behind = { col: 8, row: 0, level: 4, date: '2026-10-10', count: 100 };
    const beside = { col: 30, row: 0, level: 4, date: '2026-11-01', count: 100 };
    expect(flagBaseline(near, [peak, behind], 100, peak, span, 0)).toBeLessThan(alone);
    expect(flagBaseline(near, [peak, beside], 100, peak, span, 0)).toBe(alone);
  });

  it('never leaves the card', () => {
    expect(flagBaseline(near, [peak], 100, peak, span, 9999)).toBe(9999);
  });
});
