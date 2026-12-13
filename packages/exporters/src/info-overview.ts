import type { Metrics } from '@starforge/github-data';
import { formatNumber, plural } from './hud';
import { CONTENT, PAD, clean, percentText, type InfoCardDef, type InfoCtx } from './info-kit';

const SHOWN = 5;
const TAU = Math.PI * 2;

export interface RadarAxis {
  key: 'commits' | 'issues' | 'pullRequests' | 'reviews' | 'repos';
  label: string;
  value: number;
}

/**
 * The five numbers on the radar: commits, issues, pull requests and reviews over the window, and
 * the repositories created in it (forks not counted), which is worked out from the repository list.
 */
export function radarValues(m: Metrics): RadarAxis[] {
  const { from, to } = m.window;
  const repos = m.repositories.filter((repo) => {
    const created = repo.createdAt.slice(0, 10);
    return !repo.isFork && created >= from && created <= to;
  }).length;
  return [
    { key: 'commits', label: 'COMMITS', value: m.contributions.commits },
    { key: 'issues', label: 'ISSUES', value: m.contributions.issues },
    { key: 'pullRequests', label: 'PULL REQUESTS', value: m.contributions.pullRequests },
    { key: 'reviews', label: 'REVIEWS', value: m.contributions.reviews },
    { key: 'repos', label: 'REPOS', value: repos },
  ];
}

/** The outermost ring: the smallest power of ten, at least 100, that holds the biggest value. */
export function ringMax(values: readonly number[]): number {
  const biggest = Math.max(0, ...values);
  let ring = 100;
  while (ring < biggest) ring *= 10;
  return ring;
}

/** The ring values to draw and label: 1, 10, 100 and so on up to the outermost. */
export function ringValues(max: number): number[] {
  const rings: number[] = [];
  for (let value = 1; value <= max; value *= 10) rings.push(value);
  return rings;
}

/** How far out from the centre, 0 to 1, a value goes on the log scale. */
export function radarRadius(value: number, max: number): number {
  if (value <= 0) return 0;
  return Math.min(1, Math.log10(value + 1) / Math.log10(max + 1));
}

const f = (n: number): string => n.toFixed(1);

/** A ring segment of a donut, from one angle to another, in degrees clockwise from the top. */
export function donutPath(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  from: number,
  to: number,
): string {
  const at = (radius: number, degrees: number): string => {
    const a = ((degrees - 90) * Math.PI) / 180;
    return `${f(cx + radius * Math.cos(a))} ${f(cy + radius * Math.sin(a))}`;
  };
  const sweep = to - from;
  if (sweep >= 359.99) {
    const circle = (r: number, direction: 0 | 1): string =>
      `M${f(cx - r)} ${f(cy)}A${r} ${r} 0 1 ${direction} ${f(cx + r)} ${f(cy)}A${r} ${r} 0 1 ${direction} ${f(cx - r)} ${f(cy)}Z`;
    return circle(outer, 1) + circle(inner, 0);
  }
  const large = sweep > 180 ? 1 : 0;
  return `M${at(outer, from)}A${outer} ${outer} 0 ${large} 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 ${large} 0 ${at(inner, from)}Z`;
}

/** Where your code, your activity and your reach are, at a glance. */
export const overviewCard: InfoCardDef = {
  id: 'overview',
  title: 'Overview',
  subtitle: (m) => `@${clean(m.user.login)} · LAST 12 MONTHS`,
  chips: (m) => [
    `${formatNumber(m.totals.repositories)} ${plural(m.totals.repositories, 'REPOSITORY', 'REPOSITORIES')}`,
    `${formatNumber(m.languages.length)} ${plural(m.languages.length, 'LANGUAGE', 'LANGUAGES')}`,
  ],
  legend: (m) =>
    'Radar: counts over the last 12 months on a log scale, rings at 1, 10, 100 and so on. Repos are repositories ' +
    'you created in that window, forks not counted' +
    (m.totals.repositories > m.repositories.length ? ' (the most starred 500 are read)' : '') +
    '. Donut: your code by size, the five largest languages. Big numbers: contributions in the window, total stars and forks.',

  body(ctx: InfoCtx, top: number) {
    const { metrics, colors, text } = ctx;
    const parts: string[] = [];

    // The donut: the five largest languages and the rest, with a legend beside it.
    const cx = PAD + 130;
    const cy = top + 150;
    const languages = metrics.languages;
    if (languages.length === 0) {
      parts.push(
        text(PAD + 200, cy, 'NO LANGUAGE DATA', {
          size: 18,
          fill: colors.muted,
          spacing: 4,
          anchor: 'middle',
        }),
      );
    } else {
      const shown = languages.slice(0, SHOWN);
      const restShare = languages.slice(SHOWN).reduce((sum, l) => sum + l.share, 0);
      const slices = [
        ...shown.map((l) => ({ name: l.name, share: l.share, fill: l.color ?? colors.accent })),
        ...(restShare > 0.0005 ? [{ name: 'OTHER', share: restShare, fill: colors.muted }] : []),
      ];
      const total = slices.reduce((sum, s) => sum + s.share, 0) || 1;
      let angle = 0;
      for (const slice of slices) {
        const sweep = (slice.share / total) * 360;
        const gap = slices.length > 1 ? Math.min(1.4, sweep / 3) : 0;
        if (sweep > 0.4) {
          parts.push(
            `<path d="${donutPath(cx, cy, 112, 70, angle + gap / 2, angle + sweep - gap / 2)}" fill="${slice.fill}" fill-rule="evenodd"/>`,
          );
        }
        angle += sweep;
      }
      parts.push(
        text(cx, cy + 8, formatNumber(languages.length), {
          size: 40,
          fill: colors.text,
          anchor: 'middle',
        }),
        text(cx, cy + 34, plural(languages.length, 'LANGUAGE', 'LANGUAGES'), {
          size: 12,
          fill: colors.muted,
          spacing: 3,
          anchor: 'middle',
        }),
      );
      slices.forEach((slice, i) => {
        const y = top + 62 + i * 40;
        const label = clean(slice.name);
        parts.push(
          `<rect x="${PAD + 290}" y="${y - 14}" width="16" height="16" rx="4" fill="${slice.fill}"/>`,
          text(PAD + 316, y, label.length > 14 ? `${label.slice(0, 13)}…` : label, {
            size: 18,
            spacing: 1,
          }),
          text(PAD + 540, y, percentText(slice.share), { size: 18, anchor: 'end' }),
        );
      });
    }

    // The radar: five axes on a log scale, with the real number printed at each end.
    const rx = PAD + 852;
    const ry = top + 150;
    const radius = 118;
    const axes = radarValues(metrics);
    const max = ringMax(axes.map((axis) => axis.value));
    const angleOf = (i: number): number => -Math.PI / 2 + (i * TAU) / axes.length;
    const point = (i: number, fraction: number): [number, number] => [
      rx + radius * fraction * Math.cos(angleOf(i)),
      ry + radius * fraction * Math.sin(angleOf(i)),
    ];
    const polygon = (fraction: (i: number) => number): string =>
      axes.map((_, i) => point(i, fraction(i)).map(f).join(',')).join(' ');
    for (const ring of ringValues(max)) {
      const fraction = radarRadius(ring, max);
      parts.push(
        `<polygon points="${polygon(() => fraction)}" fill="none" ${ctx.edge(0.3)} stroke-width="1" stroke-dasharray="3 4"/>`,
        text(
          rx,
          ry + radius * fraction * Math.cos(Math.PI / axes.length) + 13,
          formatNumber(ring),
          {
            size: 10,
            fill: colors.muted,
            spacing: 1,
            anchor: 'middle',
          },
        ),
      );
    }
    axes.forEach((_, i) => {
      const [x, y] = point(i, 1);
      parts.push(
        `<line x1="${f(rx)}" y1="${f(ry)}" x2="${f(x)}" y2="${f(y)}" ${ctx.edge(0.3)} stroke-width="1"/>`,
      );
    });
    const shape = polygon((i) => radarRadius(axes[i]!.value, max));
    parts.push(
      `<polygon points="${shape}" fill="${colors.accent}" fill-opacity="0.22" stroke="${colors.accent}" stroke-width="2.4" stroke-linejoin="round"/>`,
    );
    axes.forEach((axis, i) => {
      const [x, y] = point(i, radarRadius(axis.value, max));
      parts.push(`<circle cx="${f(x)}" cy="${f(y)}" r="3.6" fill="${colors.accent}"/>`);
      const cos = Math.cos(angleOf(i));
      const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
      const lx = rx + (radius + 18) * cos;
      const ly = ry + (radius + 18) * Math.sin(angleOf(i));
      parts.push(
        text(lx, ly + (Math.sin(angleOf(i)) < -0.5 ? -14 : 4), axis.label, {
          size: 14,
          spacing: 2,
          anchor,
        }),
        text(lx, ly + (Math.sin(angleOf(i)) < -0.5 ? 2 : 22), formatNumber(axis.value), {
          size: 15,
          fill: colors.accent,
          spacing: 1,
          anchor,
        }),
      );
    });

    // The big numbers along the bottom.
    const baseY = top + 350;
    const total = metrics.contributions.calendar.reduce((sum, day) => sum + day.count, 0);
    parts.push(
      `<line x1="${PAD}" y1="${top + 304}" x2="${PAD + CONTENT}" y2="${top + 304}" ${ctx.edge(0.25)} stroke-width="1" stroke-dasharray="3 5"/>`,
    );
    (
      [
        [total, 'CONTRIBUTIONS'],
        [metrics.totals.stars, 'STARS'],
        [metrics.totals.forks, 'FORKS'],
      ] as const
    ).forEach(([value, label], i) => {
      const x = PAD + (CONTENT * (2 * i + 1)) / 6;
      parts.push(
        text(x, baseY, formatNumber(value), { size: 52, fill: colors.accent, anchor: 'middle' }),
        text(x, baseY + 28, label, { size: 14, fill: colors.muted, spacing: 4, anchor: 'middle' }),
      );
    });
    return { parts, height: 400 };
  },
};
