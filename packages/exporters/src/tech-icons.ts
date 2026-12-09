import { techIcons, type TechIcon } from './tech-icons-data';
import { findTechFolder, techLabel } from './tech-names';

export interface TechLogo {
  /** The Devicon folder, which is also the key of the logo's data. */
  folder: string;
  /** The name shown under the logo. */
  label: string;
  icon: TechIcon;
}

/** The logo for a name people write ("C#", ".NET", "node.js"), or undefined when there is none. */
export function findTechLogo(name: string): TechLogo | undefined {
  const folder = findTechFolder(name);
  const icon = folder ? techIcons[folder] : undefined;
  return folder && icon ? { folder, label: techLabel(folder), icon } : undefined;
}

/**
 * A logo drawn `size` pixels across at (x, y), as a nested svg. `prefix` makes the logo's ids unique
 * on the page, so the same logo can be drawn twice; `ink` is the colour of a one-colour logo.
 */
export function drawTechLogo(
  icon: TechIcon,
  x: number,
  y: number,
  size: number,
  prefix: string,
  ink: string,
): string {
  const body = icon.svg.split('@@FILL@@').join(ink).split('@@').join(`${prefix}-`);
  return `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size}" height="${size}" viewBox="${icon.viewBox}">${body}</svg>`;
}
