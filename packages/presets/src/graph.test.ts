import { createSampleMetrics, type Metrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { layoutDays } from './calendar-layout';
import {
  BASE_Y,
  FLOOR_Y,
  MAX_BAR,
  MIN_BAR,
  barHeight,
  buildGraph,
  graphPreset,
  levelDays,
  monthLabels,
  peakText,
} from './graph';
import { getPreset } from './registry';

const sample = createSampleMetrics();
const calendar = sample.contributions.calendar;

const withCounts = (counts: (index: number) => number): Metrics => ({
  ...sample,
  contributions: {
    ...sample.contributions,
    calendar: calendar.map((day, i) => ({ ...day, count: counts(i) })),
  },
});

describe('levelDays', () => {
  it('gives quiet days level 0', () => {
    expect(levelDays([0, 0])).toEqual([0, 0]);
  });

  it('ranks active days by quartile', () => {
    expect(levelDays([1, 2, 3, 4, 5, 6, 7, 8])).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it('keeps every day at level 1 when all the active days are alike', () => {
    expect(levelDays([3, 0, 3, 3])).toEqual([1, 0, 1, 1]);
  });

  it('handles no days at all', () => {
    expect(levelDays([])).toEqual([]);
  });
});

describe('barHeight', () => {
  it('has no bar for a day with no activity', () => {
    expect(barHeight(0, 100)).toBe(0);
    expect(barHeight(5, 0)).toBe(0);
  });

  it('gives the busiest day the tallest bar and every active day at least the minimum', () => {
    expect(barHeight(274, 274)).toBeCloseTo(MAX_BAR, 6);
    expect(barHeight(1, 100000)).toBeGreaterThanOrEqual(MIN_BAR);
  });

  it('grows with the day and follows a logarithm, so one huge day does not flatten the rest', () => {
    let previous = 0;
    for (const count of [1, 2, 5, 20, 100, 274]) {
      const height = barHeight(count, 274);
      expect(height).toBeGreaterThan(previous);
      previous = height;
    }
    expect(barHeight(3, 300)).toBeGreaterThan(MAX_BAR / 4);
  });
});

describe('buildGraph', () => {
  it('builds the requested particle count', () => {
    expect(buildGraph(sample, { particleCount: 1500 }).state.count).toBe(1500);
  });

  it('describes every calendar day once', () => {
    const { entities, state } = buildGraph(sample, { particleCount: 1500 });
    expect(entities).toHaveLength(calendar.length);
    expect(new Set(entities.map((e) => e.particle)).size).toBe(entities.length);
    for (const entity of entities) {
      expect(entity.kind).toBe('day');
      expect(entity.particle).toBeLessThan(state.count);
    }
  });

  it('puts each day on its tile, with its point above the top of its bar', () => {
    const { state, entities } = buildGraph(sample, { particleCount: 1500 });
    const { squares } = layoutDays(calendar);
    const counts = calendar.map((d) => d.count);
    const max = Math.max(...counts);
    entities.forEach((entity, i) => {
      const at = entity.particle * 3;
      expect(state.target[at]).toBeCloseTo(squares[i]!.x, 4);
      expect(state.target[at + 2]).toBeCloseTo(squares[i]!.z, 4);
      if (counts[i]! > 0) {
        expect(state.target[at + 1]).toBeCloseTo(FLOOR_Y + barHeight(counts[i]!, max) + 0.18, 4);
      } else {
        expect(state.target[at + 1]).toBeLessThan(FLOOR_Y + 0.1);
      }
    });
  });

  it('marks only the latest busiest day', () => {
    const tied = withCounts((i) => (i === 10 || i === 200 ? 50 : 1));
    const { entities } = buildGraph(tied, { particleCount: 1500 });
    expect(entities[200]!.detail).toContain('busiest day');
    expect(entities[10]!.detail).not.toContain('busiest day');
    expect(entities.filter((e) => e.detail.includes('busiest day'))).toHaveLength(1);
  });

  it('makes busier days taller', () => {
    const { state, entities } = buildGraph(sample, { particleCount: 1500 });
    const counts = calendar.map((d) => d.count);
    const busiest = counts.indexOf(Math.max(...counts));
    const quietest = counts.findIndex(
      (c) => c > 0 && c === Math.min(...counts.filter((n) => n > 0)),
    );
    expect(state.target[entities[busiest]!.particle * 3 + 1]!).toBeGreaterThan(
      state.target[entities[quietest]!.particle * 3 + 1]!,
    );
  });

  it('returns the floor and bars as one solid mesh that fits the floor', () => {
    const { mesh } = buildGraph(sample, { particleCount: 1500 });
    const { columns } = layoutDays(calendar);
    expect(mesh).toBeDefined();
    expect(mesh!.indices.length).toBeGreaterThan(0);
    let top = -Infinity;
    for (let i = 0; i < mesh!.positions.length; i += 3) {
      expect(Math.abs(mesh!.positions[i]!)).toBeLessThanOrEqual(columns / 2 + 5);
      expect(mesh!.positions[i + 1]!).toBeGreaterThanOrEqual(BASE_Y - 3);
      expect(Math.abs(mesh!.positions[i + 2]!)).toBeLessThanOrEqual(4.6);
      top = Math.max(top, mesh!.positions[i + 1]!);
    }
    expect(top).toBeGreaterThan(FLOOR_Y + MAX_BAR + 1);
  });

  it('is deterministic for a seed', () => {
    const a = buildGraph(sample, { particleCount: 1500, seed: 5 });
    const b = buildGraph(sample, { particleCount: 1500, seed: 5 });
    expect(a.state.target).toEqual(b.state.target);
    expect(a.mesh!.positions).toEqual(b.mesh!.positions);
  });

  it('keeps every value finite and gives its particles no light', () => {
    const { state } = buildGraph(sample, { particleCount: 1500 });
    expect(state.target.every(Number.isFinite)).toBe(true);
    expect(state.color.every((channel) => channel === 0)).toBe(true);
    expect(state.size.every((s) => s > 0)).toBe(true);
  });

  it('keeps the filler particles inside the floor, out of sight', () => {
    const { state, entities } = buildGraph(sample, { particleCount: 1500 });
    const { columns } = layoutDays(calendar);
    for (let i = entities.length; i < state.count; i++) {
      expect(Math.abs(state.target[i * 3]!)).toBeLessThanOrEqual(columns / 2);
      expect(state.target[i * 3 + 1]!).toBeLessThan(FLOOR_Y);
    }
  });

  it('draws no bars when nothing happened', () => {
    const result = buildGraph(
      withCounts(() => 0),
      { particleCount: 1500 },
    );
    expect(result.entities).toHaveLength(calendar.length);
    let top = -Infinity;
    for (let i = 1; i < result.mesh!.positions.length; i += 3) {
      top = Math.max(top, result.mesh!.positions[i]!);
    }
    expect(top).toBeLessThan(FLOOR_Y + 1);
    expect(result.entities.some((e) => e.detail.includes('busiest day'))).toBe(false);
  });

  it('gives every active day the same bar when the days are all alike', () => {
    const { state, entities } = buildGraph(
      withCounts(() => 3),
      { particleCount: 1500 },
    );
    const heights = new Set(entities.map((e) => state.target[e.particle * 3 + 1]!.toFixed(4)));
    expect(heights.size).toBe(1);
  });

  it('copes with an empty calendar', () => {
    const empty: Metrics = { ...sample, contributions: { ...sample.contributions, calendar: [] } };
    const result = buildGraph(empty, { particleCount: 500 });
    expect(result.entities).toEqual([]);
    expect(result.state.count).toBe(500);
    expect(result.state.target.every(Number.isFinite)).toBe(true);
  });

  it('starts scattered on request', () => {
    const { state } = buildGraph(sample, { particleCount: 500, startScattered: true });
    let moved = 0;
    for (let i = 0; i < state.position.length; i++) {
      if (state.position[i] !== state.target[i]) moved++;
    }
    expect(moved).toBeGreaterThan(0);
  });
});

describe('graphPreset', () => {
  it('is registered under its id', () => {
    expect(getPreset('graph')).toBe(graphPreset);
  });

  it('looks from an isometric-style corner and sways a little', () => {
    expect(graphPreset.view.yaw).toBeCloseTo(Math.PI / 6, 6);
    expect(graphPreset.view.pitch).toBeCloseTo(Math.atan(1 / Math.SQRT2), 3);
    expect(graphPreset.sway).toBeGreaterThan(0);
  });
});

describe('monthLabels', () => {
  const { squares } = layoutDays(calendar);
  const labels = monthLabels(calendar, squares);

  it('names the months in order, as three capital letters', () => {
    expect(labels.length).toBeGreaterThanOrEqual(11);
    expect(labels.length).toBeLessThanOrEqual(13);
    for (const label of labels) expect(label.text).toMatch(/^[A-Z]{3}$/);
    const names = [
      'JAN',
      'FEB',
      'MAR',
      'APR',
      'MAY',
      'JUN',
      'JUL',
      'AUG',
      'SEP',
      'OCT',
      'NOV',
      'DEC',
    ];
    // A rolling year can start and end in the same month, so only the order is checked.
    for (let i = 1; i < labels.length; i++) {
      const step = names.indexOf(labels[i]!.text) - names.indexOf(labels[i - 1]!.text);
      expect((step + 12) % 12).toBe(1);
    }
  });

  it('runs from the left of the image to the right, which is towards -x', () => {
    for (let i = 1; i < labels.length; i++) expect(labels[i]!.x).toBeLessThan(labels[i - 1]!.x);
  });

  it('leaves room for every label', () => {
    for (let i = 1; i < labels.length; i++) {
      expect(labels[i - 1]!.x - labels[i]!.x).toBeGreaterThanOrEqual(3);
    }
  });

  it('has none for an empty calendar', () => {
    expect(monthLabels([], [])).toEqual([]);
  });
});

describe('peakText', () => {
  it('gives the date and the count in plain capitals', () => {
    expect(peakText('2026-10-12', 274)).toBe('OCT 12: 274');
    expect(peakText('2026-01-05', 3)).toBe('JAN 5: 3');
  });
});
