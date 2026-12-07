import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { layoutDays } from './calendar-layout';

const sample = createSampleMetrics();
const calendar = sample.contributions.calendar;

describe('layoutDays', () => {
  it('has nothing to lay out for an empty calendar', () => {
    expect(layoutDays([])).toEqual({ squares: [], columns: 0 });
  });

  it('puts each day on its weekday row, with Sunday furthest from the camera', () => {
    const { squares } = layoutDays(calendar);
    calendar.forEach((day, i) => {
      const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
      expect(squares[i]!.row).toBe(weekday);
      expect(squares[i]!.z).toBe(3 - weekday);
    });
  });

  it('runs the weeks from the left of the image, which is +x, to the right', () => {
    const { squares } = layoutDays(calendar);
    expect(squares[0]!.x).toBeGreaterThan(squares[squares.length - 1]!.x);
    for (let i = 1; i < squares.length; i++) {
      expect(squares[i]!.column).toBeGreaterThanOrEqual(squares[i - 1]!.column);
    }
  });

  it('fits a year in 52 or 53 weeks and never puts two days on one square', () => {
    const { squares, columns } = layoutDays(calendar);
    expect(columns).toBeGreaterThanOrEqual(52);
    expect(columns).toBeLessThanOrEqual(53);
    expect(new Set(squares.map((s) => `${s.column},${s.row}`)).size).toBe(squares.length);
  });
});
