import { measureCardText } from './card-text';
import { plural } from './hud';
import { CONTENT, PAD, clean, type InfoCardDef, type InfoCtx, type LinkItem } from './info-kit';
import { glyphForLink } from './social-icons';
import { drawTechLogo } from './tech-icons';

const COLUMNS = 4;
const GAP = 12;
const TILE_HEIGHT = 84;
const GLYPH = 40;

/** The address as people read it: no scheme, no "www.", no trailing slash. */
export function displayAddress(url: string): string {
  return url
    .replace(/^mailto:/i, '')
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '');
}

const escapeLabel = (label: string): string => label.replace(/[\\[\]]/g, (c) => `\\${c}`);
const escapeUrl = (url: string): string =>
  url.replace(
    /[()<>"\s]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`,
  );

const markdownLink = (link: LinkItem): string =>
  `[${escapeLabel(link.label)}](${escapeUrl(link.url)})`;

/** The links on one line, to paste under the card: images cannot be clicked on GitHub. */
export function linksInline(links: readonly LinkItem[]): string {
  return links.map(markdownLink).join(' · ');
}

/** The contents of links.md: the inline line and a list, with a word on why they are there. */
export function linksMarkdown(links: readonly LinkItem[]): string {
  return [
    '# Links',
    '',
    'Links inside an image cannot be clicked on GitHub, so paste one of these under the links card.',
    '',
    linksInline(links),
    '',
    'Or as a list:',
    '',
    ...links.map((link) => `- ${markdownLink(link)}`),
    '',
  ].join('\n');
}

/** The `icon` names that were written but are not known, each once. */
export function unknownLinkIcons(links: readonly LinkItem[]): string[] {
  const seen = new Set<string>();
  const unknown: string[] = [];
  for (const link of links) {
    const icon = glyphForLink(link).unknownIcon;
    if (icon && !seen.has(icon.toLowerCase())) {
      seen.add(icon.toLowerCase());
      unknown.push(icon);
    }
  }
  return unknown;
}

function fit(label: string, max: number, size: number): number {
  let s = size;
  while (s > 9 && measureCardText(label, s, 1) > max) s -= 0.5;
  return s;
}

function shorten(text: string, max: number, size: number): string {
  if (measureCardText(text, size, 1) <= max) return text;
  let cut = text;
  while (cut.length > 1 && measureCardText(`${cut}..`, size, 1) > max) cut = cut.slice(0, -1);
  return `${cut}..`;
}

/** The links you chose, as tiles. The card cannot be clicked, so links.md has the real links. */
export const linksCard: InfoCardDef = {
  id: 'links',
  title: 'Links',
  subtitle: (m) => `@${clean(m.user.login)} · FIND ME HERE`,
  chips: (_m, content) => {
    const total = (content.links ?? []).length;
    return total === 0 ? [] : [`${total} ${plural(total, 'LINK', 'LINKS')}`, 'SEE LINKS.MD'];
  },
  legend: () =>
    'Where to find you, as you listed them in the config. Links inside an image cannot be clicked on ' +
    'GitHub, so the same links are written to links.md, ready to paste under this card.',

  body(ctx: InfoCtx, top: number) {
    const { colors, text } = ctx;
    const links = ctx.content.links ?? [];
    if (links.length === 0) {
      return {
        parts: [
          text(PAD + CONTENT / 2, top + 60, 'NO LINKS GIVEN', {
            size: 22,
            fill: colors.muted,
            spacing: 4,
            anchor: 'middle',
          }),
          text(PAD + CONTENT / 2, top + 92, 'SET "LINKS" IN YOUR STARFORGE CONFIG', {
            size: 14,
            fill: colors.muted,
            spacing: 3,
            anchor: 'middle',
          }),
        ],
        height: 130,
      };
    }

    const tileWidth = (CONTENT - (COLUMNS - 1) * GAP) / COLUMNS;
    const parts: string[] = [];
    links.forEach((link, i) => {
      const x = PAD + (i % COLUMNS) * (tileWidth + GAP);
      const y = top + Math.floor(i / COLUMNS) * (TILE_HEIGHT + GAP);
      const found = glyphForLink(link);
      parts.push(
        ctx.surface(x, y, tileWidth, TILE_HEIGHT, {
          corners: { tl: 12, br: 12 },
          fill: colors.row,
          fillOpacity: 0.75,
          edge: 0.25,
          strokeWidth: 1,
        }),
        drawTechLogo(
          found.icon,
          x + 22,
          y + (TILE_HEIGHT - GLYPH) / 2,
          GLYPH,
          `l${i}`,
          colors.accent,
        ),
      );
      const textX = x + 22 + GLYPH + 16;
      const room = tileWidth - (textX - x) - 14;
      const label = clean(link.label);
      parts.push(
        text(textX, y + 38, label, { size: fit(label, room, 18), fill: colors.text, spacing: 1 }),
        text(textX, y + 60, shorten(clean(displayAddress(link.url)), room, 11), {
          size: 11,
          fill: colors.muted,
          spacing: 1,
        }),
      );
    });
    const rows = Math.ceil(links.length / COLUMNS);
    return { parts, height: rows * (TILE_HEIGHT + GAP) - GAP };
  },
};
