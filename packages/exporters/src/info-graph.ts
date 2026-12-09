import { measureCardText } from './card-text';
import { formatNumber, plural } from './hud';
import { layoutHeatmap, type HeatCell } from './info-heatmap';
import { CONTENT, PAD, clean, type InfoCardDef, type InfoCtx } from './info-kit';
import { normalizeHex } from './skin';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** How far down a step along either axis goes for the width it goes across: tan 30 degrees. */
const TAN = Math.tan(Math.PI / 6);
/** The space between neighbouring squares, in pixels. */
const GAP = 2;
const LEFT_ROOM = 24;
const RIGHT_ROOM = 56;
/** Room above the tallest bar for the flag. */
const FLAG_ROOM = 44;
/** The tallest and the shortest bar, in pitches (the distance between neighbouring squares). */
const TALLEST = 5.4;
const SHORTEST = 0.4;
const GROWTH_SECONDS = 3;
/** The share of the growth time each bar takes; the rest is the wave that sweeps the weeks. */
const GROWTH_SHARE = 0.45;
/** How far from the neutral colour to the accent a bar of each level goes. */
const LEVEL_MIX = [0.38, 0.6, 0.8, 1] as const;
const LEFT_SHADE = 0.8;
const RIGHT_SHADE = 0.62;

export interface IsoGrid {
  /** The distance between the centres of neighbouring squares, across the page. */
  pitch: number;
  /** Half the width of a square's top, across the page. */
  half: number;
  /** Where the centre of the oldest week's Sunday goes. */
  ox: number;
  oy: number;
}

/**
 * Where a square's centre goes. Weeks run down and to the right, and weekdays down and to the
 * left, so the oldest week is at the top left, the newest at the bottom right, and Sunday is along
 * the back, as at the top of GitHub's own graph.
 */
export function centerOf(grid: IsoGrid, col: number, row: number): { x: number; y: number } {
  return {
    x: grid.ox + (col - row) * grid.pitch,
    y: grid.oy + (col + row) * grid.pitch * TAN,
  };
}

/**
 * The height of a day's bar, in pixels. It follows the logarithm of the day's contributions
 * against your busiest day, so one huge day does not flatten the rest. A day with no activity has
 * no bar, and every active day gets at least a small one so that it can be seen.
 */
export function barPixels(count: number, max: number, pitch: number): number {
  if (count <= 0 || max <= 0) return 0;
  const share = Math.min(1, Math.log1p(count) / Math.log1p(max));
  return pitch * (SHORTEST + (TALLEST - SHORTEST) * share);
}

/** Back to front, so that a bar is drawn over the ones behind it. */
export function drawOrder(cells: readonly HeatCell[]): HeatCell[] {
  return [...cells].sort((a, b) => a.col + a.row - (b.col + b.row) || a.col - b.col);
}

/** The busiest day; the latest one if several tie. */
export function peakOf(cells: readonly HeatCell[]): HeatCell | undefined {
  let peak: HeatCell | undefined;
  for (const cell of cells) {
    if (cell.count > 0 && (!peak || cell.count >= peak.count)) peak = cell;
  }
  return peak;
}

/** What the flag says: the date and the real count, in the characters the baked font has. */
export function flagLabel(cell: HeatCell): string {
  return `${MONTHS[Number(cell.date.slice(5, 7)) - 1]} ${Number(cell.date.slice(8, 10))}: ${cell.count}`;
}

/**
 * The baseline of the flag's label, in pixels. The label must stand above every bar that reaches
 * into the span it covers, the peak's own included, or it would be drawn over them and be hard to
 * read; `floor` stops it leaving the card.
 */
export function flagBaseline(
  grid: IsoGrid,
  cells: readonly HeatCell[],
  max: number,
  peak: HeatCell,
  span: { start: number; end: number },
  floor: number,
): number {
  const ht = grid.half * TAN;
  let ceiling = Infinity;
  for (const cell of [peak, ...cells]) {
    if (cell.count <= 0) continue;
    const c = centerOf(grid, cell.col, cell.row);
    if (c.x + grid.half < span.start || c.x - grid.half > span.end) continue;
    ceiling = Math.min(ceiling, c.y - ht - barPixels(cell.count, max, grid.pitch));
  }
  return Math.max(floor, ceiling - 16);
}

function rgbOf(hex: string): number[] {
  const h = normalizeHex(hex) ?? '#000000';
  return [1, 3, 5].map((at) => parseInt(h.slice(at, at + 2), 16));
}

const hexOf = (rgb: readonly number[]): string =>
  `#${rgb
    .map((channel) =>
      Math.round(Math.min(255, Math.max(0, channel)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** `a` moved `t` of the way to `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const x = rgbOf(a);
  const y = rgbOf(b);
  return hexOf(x.map((channel, i) => channel + (y[i]! - channel) * t));
}

/** `hex` with every channel multiplied by `k`: darker for k below 1. */
export function shadeHex(hex: string, k: number): string {
  return hexOf(rgbOf(hex).map((channel) => channel * k));
}

const r = (value: number): string => value.toFixed(1);
const points = (list: readonly (readonly [number, number])[]): string =>
  list.map(([x, y]) => `${r(x)},${r(y)}`).join(' ');

/** The year as a skyline: a bar for every day, drawn in a strict isometric projection. */
export const graphCard: InfoCardDef = {
  id: 'graph',
  title: 'Contribution graph',
  subtitle: (m) => `@${clean(m.user.login)} · LAST 12 MONTHS`,
  chips: (m) => {
    const calendar = m.contributions.calendar;
    if (calendar.length === 0) return [];
    const total = calendar.reduce((sum, day) => sum + day.count, 0);
    const active = calendar.filter((day) => day.count > 0).length;
    const busiest = Math.max(...calendar.map((day) => day.count));
    return [
      `${formatNumber(total)} ${plural(total, 'CONTRIBUTION', 'CONTRIBUTIONS')}`,
      `${formatNumber(active)} ACTIVE ${plural(active, 'DAY', 'DAYS')}`,
      `BUSIEST DAY ${formatNumber(busiest)}`,
    ];
  },
  legend: () =>
    "One bar per day, a week to a column, the oldest at the top left. Height is the logarithm of the day's " +
    'contributions against your busiest day, so quiet days stay visible. Colour is the quartile of your busy ' +
    'days, as in the activity card. The flag marks your busiest day.',

  body(ctx: InfoCtx, top: number) {
    const { metrics, colors, text } = ctx;
    const { cells, columns, months } = layoutHeatmap(metrics.contributions.calendar);
    if (cells.length === 0) {
      return {
        parts: [
          text(PAD + CONTENT / 2, top + 70, 'NO ACTIVITY DATA', {
            size: 22,
            fill: colors.muted,
            spacing: 4,
            anchor: 'middle',
          }),
        ],
        height: 140,
      };
    }

    const weeks = Math.max(53, columns);
    const pitch = (CONTENT - LEFT_ROOM - RIGHT_ROOM) / (weeks + 7);
    const half = pitch - GAP;
    const ht = half * TAN;
    const tallest = pitch * TALLEST;
    const grid: IsoGrid = {
      pitch,
      half,
      ox: PAD + LEFT_ROOM + 6 * pitch + half,
      oy: top + FLAG_ROOM + tallest + ht,
    };
    const height = grid.oy - top + (weeks + 5) * pitch * TAN + ht + 34;
    const max = Math.max(...cells.map((cell) => cell.count));
    const animate = ctx.motion !== 'still';
    const parts: string[] = [];

    // The level colours: from the skin's neutral to its accent, in three tones for the three faces.
    const levelColor = (level: number): string =>
      mixHex(colors.row, colors.accent, LEVEL_MIX[level - 1]!);

    // The floor: every day has a tile, and the quiet ones are all that shows of it.
    const tiles = cells
      .map((cell) => {
        const c = centerOf(grid, cell.col, cell.row);
        return `M${r(c.x)} ${r(c.y - ht)}L${r(c.x + half)} ${r(c.y)}L${r(c.x)} ${r(c.y + ht)}L${r(c.x - half)} ${r(c.y)}Z`;
      })
      .join('');
    parts.push(`<path d="${tiles}" ${ctx.track(0.1)}/>`);

    // The bars, back to front. Each grows from its base once, in a wave from the oldest week.
    for (const cell of drawOrder(cells)) {
      if (cell.count <= 0) continue;
      const c = centerOf(grid, cell.col, cell.row);
      const h = barPixels(cell.count, max, pitch);
      const base = levelColor(cell.level);
      const left = points([
        [-half, -ht],
        [0, 0],
        [0, -h],
        [-half, -ht - h],
      ]);
      const right = points([
        [0, 0],
        [half, -ht],
        [half, -ht - h],
        [0, -h],
      ]);
      const topFace = points([
        [0, -2 * ht - h],
        [half, -ht - h],
        [0, -h],
        [-half, -ht - h],
      ]);
      const faces =
        `<polygon points="${left}" fill="${shadeHex(base, LEFT_SHADE)}"/>` +
        `<polygon points="${right}" fill="${shadeHex(base, RIGHT_SHADE)}"/>` +
        `<polygon points="${topFace}" fill="${base}"/>`;
      let inner = faces;
      if (animate) {
        const start = (cell.col / Math.max(1, weeks - 1)) * (1 - GROWTH_SHARE);
        const end = start + GROWTH_SHARE;
        inner =
          `<g><animateTransform attributeName="transform" type="scale" values="1 0;1 0;1 1;1 1" ` +
          `keyTimes="0;${start.toFixed(3)};${end.toFixed(3)};1" dur="${GROWTH_SECONDS}s" fill="freeze" repeatCount="1"/>` +
          `${faces}</g>`;
      }
      parts.push(`<g transform="translate(${r(c.x)} ${r(c.y + ht)})">${inner}</g>`);
    }

    // Month names beside the front edge, and the weekday names beside the newest week, where no
    // bar can hide them.
    for (const { col, month } of months) {
      // A name in the first two weeks would hang outside the card's margin.
      if (col < 2) continue;
      const c = centerOf(grid, col, 6);
      parts.push(
        text(c.x - half - 8, c.y + ht + 5, MONTHS[month]!, {
          size: 12,
          fill: colors.muted,
          spacing: 2,
          anchor: 'end',
        }),
      );
    }
    ['MON', 'WED', 'FRI'].forEach((name, i) => {
      const c = centerOf(grid, Math.max(0, columns - 1), 1 + 2 * i);
      parts.push(
        text(c.x + half + 20, c.y + 4, name, { size: 11, fill: colors.muted, spacing: 2 }),
      );
    });

    // The flag on the busiest day, which appears once the bars have grown. It stands above every
    // bar its label would otherwise be drawn over, with a pole as long as that takes.
    const peak = peakOf(cells);
    if (peak) {
      const c = centerOf(grid, peak.col, peak.row);
      const topY = c.y - barPixels(peak.count, max, pitch);
      const flag = ctx.skin.colors.accent2;
      const label = flagLabel(peak);
      const wide = measureCardText(label, 14, 1);
      const right = c.x + 8 + wide <= PAD + CONTENT;
      const start = right ? c.x + 8 : c.x - 8 - wide;
      const baseline = flagBaseline(grid, cells, max, peak, { start, end: start + wide }, top + 14);
      const flagParts =
        `<line x1="${r(c.x)}" y1="${r(topY)}" x2="${r(c.x)}" y2="${r(baseline + 4)}" stroke="${flag}" stroke-width="2"/>` +
        text(right ? c.x + 8 : c.x - 8, baseline, label, {
          size: 14,
          fill: flag,
          spacing: 1,
          anchor: right ? 'start' : 'end',
        });
      parts.push(
        animate
          ? `<g><animate attributeName="opacity" values="0;0;1" keyTimes="0;0.85;1" dur="${GROWTH_SECONDS}s" fill="freeze" repeatCount="1"/>${flagParts}</g>`
          : `<g>${flagParts}</g>`,
      );
    }

    // The height ruler in the empty top right corner: a tick for each power of ten, and the max.
    const axisX = PAD + CONTENT - 40;
    const baseY = top + FLAG_ROOM + tallest + 12;
    const ticks = [1, 10, 100, 1000, 10000].filter((value) => value <= max);
    if (max > (ticks[ticks.length - 1] ?? 0) * 1.6) ticks.push(max);
    parts.push(
      `<line x1="${axisX}" y1="${r(baseY)}" x2="${axisX}" y2="${r(baseY - barPixels(max, max, pitch))}" ${ctx.edge(0.6)} stroke-width="1.4"/>`,
    );
    for (const value of ticks) {
      const y = baseY - barPixels(value, max, pitch);
      parts.push(
        `<line x1="${axisX - 6}" y1="${r(y)}" x2="${axisX}" y2="${r(y)}" ${ctx.edge(0.6)} stroke-width="1.4"/>`,
        text(axisX - 12, y + 4, formatNumber(value), {
          size: 11,
          fill: colors.muted,
          spacing: 1,
          anchor: 'end',
        }),
      );
    }
    parts.push(
      text(axisX, baseY + 22, 'CONTRIBUTIONS · LOG SCALE', {
        size: 11,
        fill: colors.muted,
        spacing: 2,
        anchor: 'end',
      }),
    );

    // The colour key in the empty bottom left corner: LESS, a quiet tile and four levels, MORE.
    const keyY = top + height - 8;
    const swatch = 14;
    const lessWidth = measureCardText('LESS', 12, 2);
    const swatchLeft = PAD + lessWidth + 10;
    parts.push(text(PAD, keyY, 'LESS', { size: 12, fill: colors.muted, spacing: 2 }));
    parts.push(
      `<rect x="${swatchLeft}" y="${keyY - swatch + 2}" width="${swatch}" height="${swatch}" ${ctx.track(0.1)}/>`,
    );
    for (let level = 1; level <= 4; level++) {
      parts.push(
        `<rect x="${swatchLeft + level * (swatch + 4)}" y="${keyY - swatch + 2}" width="${swatch}" height="${swatch}" fill="${levelColor(level)}"/>`,
      );
    }
    parts.push(
      text(swatchLeft + 5 * (swatch + 4) + 6, keyY, 'MORE', {
        size: 12,
        fill: colors.muted,
        spacing: 2,
      }),
    );

    return { parts, height };
  },
};
