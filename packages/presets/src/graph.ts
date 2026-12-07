import {
  createParticleState,
  createRng,
  drag,
  scatterInBox,
  spring,
  type ParticleState,
  type SolidMesh,
} from '@starforge/core';
import type { Metrics } from '@starforge/github-data';
import { ROWS, layoutDays } from './calendar-layout';
import { dayEntity } from './entities';
import { addBox, addMesh, createMeshBuilder, toMesh } from './mesh-builder';
import { hexToRgb, type Rgb } from './scale';
import { buildTextMesh } from './text';
import type { Entity, Preset, PresetOptions, PresetResult } from './types';

const DEFAULT_PARTICLES = 16000;
/** The height of a flat tile, which is also the floor every bar stands on. */
export const TILE_HEIGHT = 0.06;
/**
 * Where the floor sits. The whole scene is lowered so that the middle of the picture, bars
 * included, is at the origin, which is where the camera looks.
 */
export const BASE_Y = -1.5;
/** The top of the tiles, which every bar stands on. */
export const FLOOR_Y = BASE_Y + TILE_HEIGHT;
/** The tallest bar, for the busiest day, in squares. */
export const MAX_BAR = 7;
/** The shortest bar for an active day, so that a quiet day is still there to see. */
export const MIN_BAR = 0.15;
/** A bar is a little narrower than its square, which leaves a gap between neighbours. */
const BAR_WIDTH = 0.82;

/** How busy a day was compared with your other days: 0 for none, then four steps. */
export type Level = 0 | 1 | 2 | 3 | 4;

/** Bar colours for levels 1 to 4, from a quiet day to a busy one. */
export const LEVEL_COLORS: Record<Exclude<Level, 0>, string> = {
  1: '#1b6a3a',
  2: '#1f9a4a',
  3: '#2fcc5c',
  4: '#58f27e',
};
const COLORS = {
  1: hexToRgb(LEVEL_COLORS[1]),
  2: hexToRgb(LEVEL_COLORS[2]),
  3: hexToRgb(LEVEL_COLORS[3]),
  4: hexToRgb(LEVEL_COLORS[4]),
};

const SLAB: Rgb = [0.16, 0.19, 0.24];
const TILE_A: Rgb = [0.2, 0.24, 0.3];
const TILE_B: Rgb = [0.16, 0.2, 0.25];
/** Particles in this preset give off no light: the picture is only the lit floor and bars. */
const NO_LIGHT: Rgb = [0, 0, 0];

/**
 * The level of each day. A day with no activity is level 0. The rest are ranked by quartile of the
 * profile's own active days, like the heatmap card, so a level says how a day compares with your
 * other days, not how many contributions it had. A year where every active day is alike is all
 * level 1: nothing is made to look busy.
 */
export function levelDays(counts: readonly number[]): Level[] {
  const active = counts.filter((count) => count > 0).sort((a, b) => a - b);
  if (active.length === 0) return counts.map((): Level => 0);
  const at = (share: number): number =>
    active[Math.min(active.length - 1, Math.ceil(share * active.length) - 1)]!;
  const q1 = at(0.25);
  const q2 = at(0.5);
  const q3 = at(0.75);
  return counts.map((count): Level => {
    if (count <= 0) return 0;
    if (count > q3) return 4;
    if (count > q2) return 3;
    if (count > q1) return 2;
    return 1;
  });
}

/**
 * The height of a day's bar, in squares. It follows the logarithm of the day's contributions
 * against your busiest day, so one huge day does not flatten the rest of the year. A day with no
 * activity has no bar, and every active day gets at least `MIN_BAR`.
 */
export function barHeight(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  const share = Math.min(1, Math.log1p(count) / Math.log1p(max));
  return MIN_BAR + (MAX_BAR - MIN_BAR) * share;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** The weekday rows that get a name: Monday, Wednesday and Friday, as on GitHub's own graph. */
const WEEKDAY_ROWS: readonly (readonly [number, string])[] = [
  [1, 'MON'],
  [3, 'WED'],
  [5, 'FRI'],
];
const LABEL_COLOR = hexToRgb('#8b9bb0');
const PEAK_COLOR = hexToRgb('#e38a00');
const LABEL_DEPTH = 0.12;
/** The fewest weeks a month label needs before the next one. */
const MONTH_ROOM = 4;

export interface MonthLabel {
  text: string;
  /** World x of the label's week. */
  x: number;
}

/**
 * One label per calendar month, at the week its first day falls in. A label without room before
 * the next one (the partial month at the start of the year, say) is left out, so none overlap.
 */
export function monthLabels(
  calendar: readonly { date: string }[],
  squares: readonly { column: number; x: number }[],
): MonthLabel[] {
  const all: { text: string; column: number; x: number }[] = [];
  let last = '';
  calendar.forEach((day, i) => {
    const month = day.date.slice(0, 7);
    if (month === last) return;
    last = month;
    const square = squares[i]!;
    all.push({
      text: MONTHS[Number(day.date.slice(5, 7)) - 1]!,
      column: square.column,
      x: square.x,
    });
  });
  return all
    .filter((label, i) => i === all.length - 1 || all[i + 1]!.column - label.column >= MONTH_ROOM)
    .map(({ text, x }) => ({ text, x }));
}

/** What the peak flag says: the date and the count, in plain capitals the baked font has. */
export function peakText(date: string, count: number): string {
  return `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}: ${count}`;
}

interface Labels {
  months: readonly MonthLabel[];
  peak: { x: number; z: number; height: number; text: string } | undefined;
}

interface Bar {
  x: number;
  z: number;
  height: number;
  level: Exclude<Level, 0>;
}

/** The floor, its tiles and every bar, as one solid mesh. */
function buildBoard(columns: number, bars: readonly Bar[], labels: Labels): SolidMesh {
  const b = createMeshBuilder();
  addBox(b, [0, BASE_Y - 0.15, 0], [columns + 1.2, 0.3, ROWS + 1.2], SLAB);
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < ROWS; row++) {
      addBox(
        b,
        [(columns - 1) / 2 - column, BASE_Y + TILE_HEIGHT / 2, (ROWS - 1) / 2 - row],
        [0.94, TILE_HEIGHT, 0.94],
        (column + row) % 2 === 0 ? TILE_A : TILE_B,
      );
    }
  }
  for (const bar of bars) {
    addBox(
      b,
      [bar.x, FLOOR_Y + bar.height / 2, bar.z],
      [BAR_WIDTH, bar.height, BAR_WIDTH],
      COLORS[bar.level],
    );
  }
  if (columns > 0) {
    // Months stand under the front edge, reading left to right; weekdays stand beyond the oldest
    // end, level with their rows.
    for (const month of labels.months) {
      const text = buildTextMesh(month.text, { size: 0.9, depth: LABEL_DEPTH, color: LABEL_COLOR });
      addMesh(b, text.mesh, [month.x + 0.45, BASE_Y - 1.7, -(ROWS + 1.2) / 2]);
    }
    for (const [row, name] of WEEKDAY_ROWS) {
      const text = buildTextMesh(name, {
        size: 0.7,
        depth: LABEL_DEPTH,
        color: LABEL_COLOR,
        align: 'right',
      });
      addMesh(b, text.mesh, [(columns - 1) / 2 + 0.6, FLOOR_Y, (ROWS - 1) / 2 - row]);
    }
  }
  const peak = labels.peak;
  if (peak) {
    // A thin pole above the busiest day's bar, with a flag that flies towards the older weeks.
    const top = FLOOR_Y + peak.height;
    addBox(b, [peak.x, top + 0.9, peak.z], [0.16, 1.8, 0.16], PEAK_COLOR);
    const flag = buildTextMesh(peak.text, {
      size: 1,
      depth: LABEL_DEPTH,
      color: PEAK_COLOR,
      align: 'right',
    });
    addMesh(b, flag.mesh, [peak.x - 0.2, top + 0.9, peak.z]);
  }
  return toMesh(b);
}

function put(state: ParticleState, index: number, x: number, y: number, z: number): void {
  const i = index * 3;
  state.target[i] = x;
  state.target[i + 1] = y;
  state.target[i + 2] = z;
  state.color[i] = NO_LIGHT[0];
  state.color[i + 1] = NO_LIGHT[1];
  state.color[i + 2] = NO_LIGHT[2];
  state.size[index] = 1;
}

/**
 * Data encodings:
 * - one bar per calendar day, a week to a column and a weekday to a row, laid out like GitHub's
 *   own graph
 * - the bar's height is the logarithm of that day's contributions against your busiest day
 * - the bar's colour is how busy the day was compared with your other active days (a quartile)
 * - a flat tile is a day with no activity
 *
 * The picture is solid: the floor and every bar are lit triangles. The particles give off no
 * light. There is one per day, above its bar, so a viewer can explain a day on hover (these are
 * the returned entities), and the rest only fill out the particle count so presets can morph into
 * one another.
 */
export function buildGraph(metrics: Metrics, options: PresetOptions = {}): PresetResult {
  const seed = options.seed ?? 1;
  const rng = createRng(seed);
  const calendar = metrics.contributions.calendar;
  const { squares, columns } = layoutDays(calendar);
  const counts = calendar.map((day) => day.count);
  const levels = levelDays(counts);
  const max = Math.max(0, ...counts);
  const peak = max > 0 ? counts.lastIndexOf(max) : -1;

  const requested = options.particleCount ?? DEFAULT_PARTICLES;
  const dustCount = Math.max(0, requested - calendar.length);
  const state = createParticleState(calendar.length + dustCount);
  const entities: Entity[] = [];
  const bars: Bar[] = [];
  let index = 0;

  calendar.forEach((day, i) => {
    const square = squares[i]!;
    const level = levels[i]!;
    const entity = dayEntity(index, day);
    const detail = i === peak ? `${entity.detail} · busiest day` : entity.detail;
    entities.push({ ...entity, detail });
    if (level === 0) {
      put(state, index++, square.x, FLOOR_Y + 0.04, square.z);
      return;
    }
    const height = barHeight(counts[i]!, max);
    bars.push({ x: square.x, z: square.z, height, level });
    put(state, index++, square.x, FLOOR_Y + height + 0.18, square.z);
  });

  const labels: Labels = {
    months: monthLabels(calendar, squares),
    peak:
      peak >= 0
        ? {
            x: squares[peak]!.x,
            z: squares[peak]!.z,
            height: barHeight(counts[peak]!, max),
            text: peakText(calendar[peak]!.date, counts[peak]!),
          }
        : undefined,
  };

  // The filler sits inside the floor, out of sight.
  const halfWidth = Math.max(columns / 2, 1);
  for (let n = 0; n < dustCount; n++) {
    put(state, index++, (rng() * 2 - 1) * halfWidth, BASE_Y - 0.1, (rng() * 2 - 1) * (ROWS / 2));
  }

  if (options.startScattered) {
    scatterInBox(state, rng, Math.max(columns / 2 + 2, 10));
  } else {
    state.position.set(state.target);
  }

  return {
    state,
    seed,
    entities,
    mesh: buildBoard(columns, bars, labels),
    behaviours: [spring({ stiffness: 6, damping: 4 }), drag({ coefficient: 0.2 })],
  };
}

export const graphPreset: Preset = {
  id: 'graph',
  name: 'Contribution graph',
  legend:
    'Each bar is a day, a week to a column · its height is the logarithm of that day’s contributions · its colour is how busy the day was among your active days · a flat tile is a quiet day · the flag marks your busiest day, with its date and count',
  caption:
    'Bar: one per day · Height: log of contributions · Colour: quartile of busy days · Flag: busiest day',
  // An isometric-style corner view: the camera is about 35.26 degrees above, as in true isometric,
  // but only 30 degrees round, so that a 53-week board lies across a wide frame instead of along
  // its diagonal. A narrow field of view from far away keeps it looking flat-projected.
  view: { yaw: Math.PI / 6, pitch: 0.6155, distance: 150, fov: 0.2 },
  sway: 0.1,
  size: { width: 960, height: 480 },
  build: buildGraph,
};
