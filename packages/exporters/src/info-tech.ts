import { measureCardText } from './card-text';
import { plural } from './hud';
import { CONTENT, PAD, clean, type InfoCardDef, type InfoCtx, type TechGroup } from './info-kit';
import { drawTechLogo, findTechLogo } from './tech-icons';
import type { TechIcon } from './tech-icons-data';

const COLUMNS = 8;
const GAP = 12;
const TILE_HEIGHT = 104;
const LOGO = 48;
const HEADING = 34;

/**
 * What the user wrote for `techStack`, as groups: a plain list is one group without a title, and
 * named groups keep the order they were written in. Names are trimmed and empty ones dropped.
 */
export function techGroups(
  input: readonly string[] | Readonly<Record<string, readonly string[]>>,
): TechGroup[] {
  const tidy = (names: readonly string[]): string[] =>
    names.map((name) => name.trim()).filter((name) => name.length > 0);
  if (Array.isArray(input)) return [{ names: tidy(input as readonly string[]) }];
  const record = input as Readonly<Record<string, readonly string[]>>;
  return Object.entries(record)
    .map(([title, names]) => ({ title: title.trim(), names: tidy(names) }))
    .filter((group) => group.names.length > 0);
}

/** The names that have no logo, each once, in the order they were written. */
export function unknownTechNames(groups: readonly TechGroup[]): string[] {
  const seen = new Set<string>();
  const unknown: string[] = [];
  for (const group of groups) {
    for (const name of group.names) {
      const key = name.toLowerCase();
      if (findTechLogo(name) || seen.has(key)) continue;
      seen.add(key);
      unknown.push(name);
    }
  }
  return unknown;
}

/** The largest size at most `size`, but not below 9, at which `label` fits in `max` pixels. */
function fit(label: string, max: number, size: number): number {
  let s = size;
  while (s > 9 && measureCardText(label, s, 1) > max) s -= 0.5;
  return s;
}

/** The ink for one-colour logos on a pearl plate: dark indigo, the glass skin's own text colour. */
const PLATE_INK = '#1b1f3b';

/**
 * A logo on its tile. In dark glass the logo sits on a pearl plate, like an app icon on a widget,
 * so that a brand colour close to the glass (a purple logo on a violet panel) still reads, and a
 * one-colour logo is drawn dark on it. Everywhere else it is the logo alone.
 */
function logoOnTile(
  ctx: InfoCtx,
  icon: TechIcon,
  centre: number,
  tileY: number,
  index: number,
): string {
  const plate = ctx.skin.glass === true && ctx.skin.light !== true;
  const pearl = plate
    ? `<rect x="${(centre - LOGO / 2 - 8).toFixed(1)}" y="${tileY + 6}" width="${LOGO + 16}" height="${LOGO + 16}" rx="14" fill="#ffffff" fill-opacity="0.92"/>`
    : '';
  return (
    pearl +
    drawTechLogo(
      icon,
      centre - LOGO / 2,
      tileY + 14,
      LOGO,
      `t${index}`,
      plate ? PLATE_INK : ctx.colors.text,
    )
  );
}

/** The technologies you chose, with their logos. A list, not a measurement. */
export const techCard: InfoCardDef = {
  id: 'tech',
  title: 'Tech stack',
  subtitle: (m) => `@${clean(m.user.login)} · YOUR STACK`,
  chips: (_m, content) => {
    const total = (content.techStack ?? []).reduce((sum, group) => sum + group.names.length, 0);
    return total === 0
      ? []
      : [`${total} ${plural(total, 'TECHNOLOGY', 'TECHNOLOGIES')}`, 'CHOSEN BY YOU'];
  },
  legend: () =>
    'The technologies you chose in the config, in the groups and the order you gave them: a list, not a ' +
    'measurement of your code (the languages card measures that). Logos are from Devicon. A name with no ' +
    'logo is drawn as text.',

  body(ctx: InfoCtx, top: number) {
    const { colors, text } = ctx;
    const groups = ctx.content.techStack ?? [];
    if (groups.length === 0) {
      return {
        parts: [
          text(PAD + CONTENT / 2, top + 60, 'NO TECH STACK GIVEN', {
            size: 22,
            fill: colors.muted,
            spacing: 4,
            anchor: 'middle',
          }),
          text(PAD + CONTENT / 2, top + 92, 'SET "TECHSTACK" IN YOUR STARFORGE CONFIG', {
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
    let y = top;
    let drawn = 0;
    for (const group of groups) {
      if (group.title) {
        parts.push(
          text(PAD, y + 20, clean(group.title), { size: 14, fill: colors.label, spacing: 4 }),
        );
        y += HEADING;
      }
      group.names.forEach((name, i) => {
        const x = PAD + (i % COLUMNS) * (tileWidth + GAP);
        const tileY = y + Math.floor(i / COLUMNS) * (TILE_HEIGHT + GAP);
        const centre = x + tileWidth / 2;
        parts.push(
          ctx.surface(x, tileY, tileWidth, TILE_HEIGHT, {
            corners: { tl: 12, br: 12 },
            fill: colors.row,
            fillOpacity: 0.75,
            edge: 0.25,
            strokeWidth: 1,
          }),
        );
        const logo = findTechLogo(name);
        if (logo) {
          parts.push(logoOnTile(ctx, logo.icon, centre, tileY, drawn++));
          const label = clean(logo.label);
          parts.push(
            text(centre, tileY + 88, label, {
              size: fit(label, tileWidth - 14, 12),
              fill: colors.text,
              spacing: 1,
              anchor: 'middle',
            }),
          );
        } else {
          const label = clean(name);
          parts.push(
            text(centre, tileY + 54, label, {
              size: fit(label, tileWidth - 16, 18),
              fill: colors.text,
              spacing: 1,
              anchor: 'middle',
            }),
            text(centre, tileY + 88, 'NO LOGO', {
              size: 10,
              fill: colors.muted,
              spacing: 2,
              anchor: 'middle',
            }),
          );
        }
      });
      y += Math.ceil(group.names.length / COLUMNS) * (TILE_HEIGHT + GAP) + 6;
    }
    return { parts, height: y - top - GAP };
  },
};
