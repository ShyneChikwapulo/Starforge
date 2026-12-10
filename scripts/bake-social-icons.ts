/**
 * Bakes the social and contact glyphs for the links card from Simple Icons (CC0).
 *
 *   pnpm exec tsx scripts/bake-social-icons.ts
 *
 * Finds the latest Simple Icons version, downloads each glyph listed in social-names.ts, keeps
 * only its path data (checked to contain nothing but path commands and numbers), and writes
 * packages/exporters/src/social-icons-data.ts. A glyph Simple Icons does not have is taken from
 * Devicon's single-colour variant when there is one. Contact sheets and a report go to
 * .starforge/icons/.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { SOCIAL_NAMES } from '../packages/exporters/src/social-names';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, '.starforge', 'cache', 'social');
const OUTPUT = join(ROOT, 'packages', 'exporters', 'src', 'social-icons-data.ts');
const OUT_DIR = join(ROOT, '.starforge', 'icons');
const USER_AGENT = 'starforge-bake (https://github.com/ShyneChikwapulo/Starforge)';
const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons';
const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz0-9eE+\-., \n\r\t]+$/;

interface Glyph {
  viewBox: string;
  svg: string;
}

async function download(url: string, cacheName: string): Promise<string | null> {
  await mkdir(CACHE, { recursive: true });
  const file = join(CACHE, cacheName);
  if (existsSync(file)) return readFile(file, 'utf8');
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) return null;
  const text = await response.text();
  await writeFile(file, text);
  return text;
}

/** The path data of an svg that is nothing but paths, or null. */
function pathsOf(svg: string): { viewBox: string; paths: string[] } | null {
  if (
    /<(script|style|foreignObject|image|use|text|switch|animate|set|a|circle|rect|ellipse|line|polygon|polyline|g|defs|mask|clipPath)[\s>/]/i.test(
      svg,
    )
  )
    return null;
  const viewBox = /viewBox="([^"]+)"/i.exec(svg)?.[1];
  if (!viewBox) return null;
  const paths = [...svg.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((m) => m[1]!.trim());
  if (paths.length === 0 || paths.some((d) => !PATH_DATA.test(d))) return null;
  return { viewBox, paths };
}

function glyphOf(found: { viewBox: string; paths: string[] }): Glyph {
  const body = found.paths.map((d) => `<path d="${d.replace(/\s+/g, ' ')}"/>`).join('');
  return { viewBox: found.viewBox, svg: `<g fill="@@FILL@@">${body}</g>` };
}

function sheet(glyphs: [string, Glyph][], fill: string, background: string, ink: string): string {
  const columns = 11;
  const cell = 104;
  const rows = Math.ceil(glyphs.length / columns);
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * cell}" height="${rows * cell}" viewBox="0 0 ${columns * cell} ${rows * cell}">`,
    `<rect width="100%" height="100%" fill="${background}"/>`,
  ];
  glyphs.forEach(([slug, glyph], n) => {
    const x = (n % columns) * cell + 24;
    const y = Math.floor(n / columns) * cell + 10;
    parts.push(
      `<svg x="${x}" y="${y}" width="56" height="56" viewBox="${glyph.viewBox}">${glyph.svg.split('@@FILL@@').join(fill)}</svg>`,
      `<text x="${x + 28}" y="${y + 76}" font-size="10" font-family="sans-serif" text-anchor="middle" fill="${ink}">${slug}</text>`,
    );
  });
  parts.push('</svg>');
  return parts.join('');
}

async function main(): Promise<void> {
  const meta = await fetch('https://data.jsdelivr.com/v1/packages/npm/simple-icons', {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!meta.ok) throw new Error(`could not look up the Simple Icons version (${meta.status})`);
  const version = ((await meta.json()) as { tags?: { latest?: string } }).tags?.latest;
  if (!version) throw new Error('no latest Simple Icons version');
  const base = `https://cdn.jsdelivr.net/npm/simple-icons@${version}/icons`;

  const baked: [string, Glyph][] = [];
  const from: Record<string, string> = {};
  const missing: string[] = [];
  for (const [slug] of SOCIAL_NAMES) {
    let glyph: Glyph | null = null;
    try {
      const svg = await download(`${base}/${slug}.svg`, `si-${version}-${slug}.svg`);
      const found = svg ? pathsOf(svg) : null;
      if (found) {
        glyph = glyphOf(found);
        from[slug] = `Simple Icons ${version}`;
      }
    } catch {
      glyph = null;
    }
    if (!glyph) {
      try {
        const svg = await download(`${DEVICON}/${slug}/${slug}-plain.svg`, `dv-${slug}-plain.svg`);
        const found = svg ? pathsOf(svg) : null;
        if (found) {
          glyph = glyphOf(found);
          from[slug] = 'Devicon v2.16.0 (plain)';
        }
      } catch {
        glyph = null;
      }
    }
    if (glyph) baked.push([slug, glyph]);
    else missing.push(slug);
  }

  const entries = baked.map(
    ([slug, glyph]) =>
      `  ${JSON.stringify(slug)}: { mono: true, viewBox: ${JSON.stringify(glyph.viewBox)}, svg: ${JSON.stringify(glyph.svg)} },`,
  );
  await writeFile(
    OUTPUT,
    `// Generated by scripts/bake-social-icons.ts. Do not edit by hand.
//
// Glyphs from Simple Icons (https://simpleicons.org, CC0 1.0), version ${version}, and, for the
// ones it does not have, Devicon (https://devicon.dev, MIT). The glyphs are trademarks of their
// owners. Each is plain path data; "@@FILL@@" is replaced with the colour to draw it in.

import type { TechIcon } from './tech-icons-data';

export const socialIcons: Record<string, TechIcon> = {
${entries.join('\n')}
};
`,
  );
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(
    join(OUT_DIR, 'social-dark.png'),
    new Resvg(sheet(baked, '#fcee09', '#0d1117', '#8b9bb0')).render().asPng(),
  );
  await writeFile(
    join(OUT_DIR, 'social-light.png'),
    new Resvg(sheet(baked, '#8250df', '#ffffff', '#57606a')).render().asPng(),
  );
  await writeFile(
    join(OUT_DIR, 'social-report.json'),
    `${JSON.stringify({ version, from, missing }, null, 2)}\n`,
  );
  console.log(`baked ${baked.length} glyphs from Simple Icons ${version}`);
  console.log(
    'from Devicon instead:',
    Object.entries(from)
      .filter(([, s]) => s.startsWith('Devicon'))
      .map(([k]) => k)
      .join(', ') || 'none',
  );
  console.log('missing:', missing.join(', ') || 'none');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
