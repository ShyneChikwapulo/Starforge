import { getStreaks, type Metrics } from '@starforge/github-data';
import { GlyphSet, drawText, escapeXml, measureCardText, type DrawTextStyle } from './card-text';
import { chromeLayer } from './chrome';
import { glassSurface } from './glass';
import { fit, formatNumber, plural } from './hud';
import { drawableText } from './info-quote';
import type { Skin } from './skin';

/**
 * The glass hero: an identity card with the name, the top languages, a sentence of facts and a
 * portrait that bleeds off the bottom. Nothing on it moves.
 */

const VIEW_WIDTH = 1200;
const VIEW_HEIGHT = 520;
const LEFT = 72;
const COLUMN = 600;
/** The portrait runs to the wallpaper's right and bottom edges. */
const PORTRAIT = { x: 700, y: 36, width: 484, height: 468 } as const;

export interface GlassHeroOptions {
  /** Pixel width. The height follows the card's shape. Default 1200. */
  width?: number;
  skin: Skin;
  /** A data URI of the portrait. Without it the initials are drawn. */
  portrait?: string;
  /** The user's own words, in place of the sentence built from the data. */
  text?: string;
}

function wrap(content: string, size: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of content.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measureCardText(next, size) > COLUMN) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1]}…`;
  return kept;
}

/** Only what the data says: contributions are not known per language, so the two stay apart. */
function summaryOf(metrics: Metrics, total: number): string {
  const repos = metrics.totals.repositories;
  const top = metrics.languages.slice(0, 2).map((language) => language.name);
  const streak = getStreaks(metrics).current;
  const parts = [
    `${formatNumber(total)} ${plural(total, 'contribution', 'contributions')} in the last 12 months.`,
    `${formatNumber(repos)} ${plural(repos, 'repository', 'repositories')}` +
      (top.length > 0 ? `, mostly written in ${top.join(' and ')}.` : '.'),
  ];
  if (streak > 0) {
    parts.push(`Current streak: ${streak} ${plural(streak, 'day', 'days')}.`);
  }
  return parts.join(' ');
}

export function renderGlassHeroSvg(metrics: Metrics, options: GlassHeroOptions): string {
  const { skin, portrait } = options;
  const width = options.width ?? VIEW_WIDTH;
  const height = Math.round((width * VIEW_HEIGHT) / VIEW_WIDTH);
  const { accent, text: WHITE, muted, soft } = skin.colors;
  const title = skin.colors.title ?? WHITE;
  const { user } = metrics;
  const total = metrics.contributions.calendar.reduce((sum, day) => sum + day.count, 0);
  const streak = getStreaks(metrics).current;
  const glyphs = new GlyphSet();
  const draw = (x: number, y: number, content: string, style: DrawTextStyle): string =>
    drawText(glyphs, x, y, content, style);
  const parts: string[] = [chromeLayer(VIEW_WIDTH, VIEW_HEIGHT, 'none', skin)];

  const name = drawableText(user.name ?? '').trim() || user.login;
  let size = 64;
  while (size > 34 && measureCardText(name, size) > COLUMN) size -= 2;
  let shown = name;
  for (let max = name.length - 1; max > 3 && measureCardText(shown, size) > COLUMN; max--) {
    shown = fit(name, max);
  }
  parts.push(draw(LEFT, 142, shown, { size, fill: title }));

  const site = 'GitHub  ·';
  parts.push(
    draw(LEFT, 186, site, { size: 24, fill: soft }),
    draw(LEFT + measureCardText(site, 24) + 12, 186, `@${user.login}`, {
      size: 24,
      fill: accent,
    }),
  );

  let x = LEFT;
  for (const language of metrics.languages.slice(0, 3)) {
    const share = language.share * 100;
    const label = `${fit(drawableText(language.name), 14)}  ${share >= 1 ? `${Math.round(share)}%` : '<1%'}`;
    const w = Math.ceil(measureCardText(label, 18)) + 52;
    parts.push(
      glassSurface(skin, x, 212, w, 38),
      `<circle cx="${x + 20}" cy="231" r="6" fill="${language.color ?? accent}"/>`,
      draw(x + 34, 237, label, { size: 18, fill: WHITE }),
    );
    x += w + 12;
  }

  const own = drawableText(options.text ?? '').trim();
  wrap(own || summaryOf(metrics, total), 22, 3).forEach((line, i) => {
    parts.push(draw(LEFT, 300 + i * 30, line, { size: 22, fill: soft }));
  });

  const link = 'View profile';
  const linkWidth = measureCardText(link, 20);
  const arrow = LEFT + linkWidth + 14;
  parts.push(
    draw(LEFT, 408, link, { size: 20, fill: WHITE }),
    `<path d="M${LEFT},415 h${linkWidth.toFixed(1)}" stroke="${WHITE}" stroke-width="1.5"/>`,
    `<path d="M${arrow.toFixed(1)},401 h18 m-7,-6 l7,6 l-7,6" fill="none" stroke="${WHITE}" stroke-width="1.8"/>`,
    draw(arrow + 32, 408, `github.com/${user.login}`, { size: 18, fill: muted }),
  );

  const pills = [
    { label: `${formatNumber(total)} ${plural(total, 'contribution', 'contributions')}` },
    { label: `${streak} day streak`, dashed: true },
  ];
  let pillX = LEFT;
  for (const pill of pills) {
    const w = Math.ceil(measureCardText(pill.label, 20)) + 48;
    const stroke = pill.dashed
      ? `stroke="${muted}" stroke-opacity="0.6" stroke-dasharray="5 5"`
      : `stroke="${accent}"`;
    parts.push(
      `<rect x="${pillX}" y="436" width="${w}" height="48" rx="24" fill="none" ${stroke} stroke-width="1.4"/>`,
      draw(pillX + w / 2, 467, pill.label, { size: 20, fill: WHITE, anchor: 'middle' }),
    );
    pillX += w + 12;
  }

  const centre = PORTRAIT.x + PORTRAIT.width / 2;
  const defs: string[] = [];
  parts.push('<g clip-path="url(#glassClip)">');
  defs.push(
    `<radialGradient id="heroGlow"><stop offset="0" stop-color="${skin.light ? '#2dd4bf' : '#10b981'}" stop-opacity="${skin.light ? 0.5 : 0.6}"/><stop offset="1" stop-color="${skin.light ? '#2dd4bf' : '#10b981'}" stop-opacity="0"/></radialGradient>`,
  );
  parts.push(`<ellipse cx="${centre}" cy="400" rx="420" ry="340" fill="url(#heroGlow)"/>`);
  if (portrait) {
    const { x: px, y: py, width: pw, height: ph } = PORTRAIT;
    const box = `x="${px}" y="${py}" width="${pw}" height="${ph}"`;
    defs.push(
      `<filter id="heroGrey" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.08" intercept="-0.04"/><feFuncG type="linear" slope="1.08" intercept="-0.04"/><feFuncB type="linear" slope="1.08" intercept="-0.04"/></feComponentTransfer></filter>`,
      `<linearGradient id="heroLeftFade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${(60 / pw).toFixed(3)}" stop-color="#fff"/></linearGradient>`,
      `<linearGradient id="heroTopFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${(30 / ph).toFixed(3)}" stop-color="#fff"/></linearGradient>`,
      `<mask id="heroLeft" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="url(#heroLeftFade)"/></mask>`,
      `<mask id="heroTop" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="url(#heroTopFade)"/></mask>`,
    );
    parts.push(
      `<g mask="url(#heroLeft)"><g mask="url(#heroTop)"><image ${box} preserveAspectRatio="xMidYMin slice" filter="url(#heroGrey)" href="${escapeXml(portrait)}"/></g></g>`,
    );
  } else {
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => [...word][0] ?? '')
      .join('')
      .toUpperCase();
    parts.push(
      `<circle cx="${centre}" cy="260" r="130" fill="#ffffff" fill-opacity="${skin.light ? 0.55 : 0.07}" stroke="url(#glassBorder)"/>`,
      draw(centre, 292, initials, { size: 96, fill: title, anchor: 'middle' }),
    );
  }
  parts.push('</g>');

  const description =
    `GitHub profile for ${user.login}: ` +
    `${formatNumber(total)} ${plural(total, 'contribution', 'contributions')} in the last 12 months`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" role="img" aria-labelledby="hero-title">
<title id="hero-title">${escapeXml(description)}</title>
<defs>
${defs.join('\n')}
${glyphs.definitions()}
</defs>
${parts.join('\n')}
</svg>
`;
}
