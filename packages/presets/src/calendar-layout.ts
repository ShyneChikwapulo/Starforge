import type { ContributionDay } from '@starforge/github-data';

/** One row per weekday, Sunday first, as on GitHub's own contribution graph. */
export const ROWS = 7;
const DAY_MS = 86_400_000;

export interface Square {
  /** The week, counting from the oldest. */
  column: number;
  /** The weekday, 0 for Sunday. */
  row: number;
  /** World position of the square's centre. */
  x: number;
  z: number;
}

/**
 * Where each day stands. Weeks run from the left of the image to the right, which the renderer
 * draws towards -x, and Sunday is furthest from the camera, as at the top of GitHub's graph.
 */
export function layoutDays(calendar: readonly ContributionDay[]): {
  squares: Square[];
  columns: number;
} {
  if (calendar.length === 0) return { squares: [], columns: 0 };
  const times = calendar.map((day) => Date.parse(`${day.date}T00:00:00Z`));
  const start = Math.min(...times);
  const firstWeekday = new Date(start).getUTCDay();
  const placed = times.map((time) => ({
    column: Math.floor((Math.round((time - start) / DAY_MS) + firstWeekday) / 7),
    row: new Date(time).getUTCDay(),
  }));
  const columns = Math.max(...placed.map((square) => square.column)) + 1;
  return {
    columns,
    squares: placed.map(({ column, row }) => ({
      column,
      row,
      x: (columns - 1) / 2 - column,
      z: (ROWS - 1) / 2 - row,
    })),
  };
}
