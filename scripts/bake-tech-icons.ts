/**
 * Bakes vector logos from Devicon (MIT) for the tech stack and links cards.
 *
 *   pnpm exec tsx scripts/bake-tech-icons.ts
 *
 * Downloads each logo listed in tech-names.ts, keeps only plain shapes (no scripts, styles, images,
 * references to other files or text), marks logos that are a single dark colour so they can be drawn
 * in the skin's text colour, and writes packages/exporters/src/tech-icons-data.ts. Contact sheets
 * and a report go to .starforge/icons/.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { TECH_NAMES } from '../packages/exporters/src/tech-names';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, '.starforge', 'cache', 'devicon');
const OUTPUT = join(ROOT, 'packages', 'exporters', 'src', 'tech-icons-data.ts');
const REPORT = join(ROOT, '.starforge', 'icons', 'tech-report.json');
const DEVICON_VERSION = 'v2.16.0';
const BASE = `https://cdn.jsdelivr.net/gh/devicons/devicon@${DEVICON_VERSION}/icons`;
const VARIANTS = ['original', 'plain', 'original-wordmark', 'plain-wordmark'];
const USER_AGENT = 'starforge-bake (https://github.com/ShyneChikwapulo/Starforge)';
const ALLOWED = new Set([
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'polygon',
  'polyline',
  'line',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
]);

interface Icon {
  mono: boolean;
  viewBox: string;
  svg: string;
}

async function fetchSvg(folder: string, variant: string): Promise<string | null> {
  await mkdir(CACHE, { recursive: true });
  const file = join(CACHE, `${folder}-${variant}.svg`);
  if (existsSync(file)) return readFile(file, 'utf8');
  const response = await fetch(`${BASE}/${folder}/${folder}-${variant}.svg`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) return null;
  const text = await response.text();
  await writeFile(file, text);
  return text;
}

function isDark(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (v === 'black') return true;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v)?.[1];
  if (!hex) return false;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16));
  return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255 < 0.25;
}

/** Plain shapes only, with the ids made safe to put in a page next to other logos. */
function clean(svg: string): Icon | string {
  if (/<(script|style|foreignObject|image|use|text|switch|animate|set|a)[\s>/]/i.test(svg)) {
    return 'uses an element that is not plain shapes';
  }
  if (/\son[a-z]+\s*=|javascript:|data:/i.test(svg)) return 'has a script or data reference';
  const open = /<svg\b[^>]*>/i.exec(svg);
  const close = svg.lastIndexOf('</svg>');
  if (!open || close < 0) return 'is not an svg';
  let viewBox = /viewBox="([^"]+)"/i.exec(open[0])?.[1];
  if (!viewBox) {
    const w = /\swidth="([\d.]+)/i.exec(open[0])?.[1];
    const h = /\sheight="([\d.]+)/i.exec(open[0])?.[1];
    if (!w || !h) return 'has no size';
    viewBox = `0 0 ${w} ${h}`;
  }
  let inner = svg
    .slice(open.index + open[0].length, close)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim();
  if (!inner || inner.length > 30000) return 'is empty or too large';
  for (const tag of inner.match(/<\/?[A-Za-z][\w:-]*/g) ?? []) {
    if (!ALLOWED.has(tag.replace(/^<\/?/, '').toLowerCase()))
      return `uses <${tag.replace(/^<\/?/, '')}>`;
  }
  inner = inner
    .replace(/\bid="([^"]+)"/g, 'id="@@$1"')
    .replace(/url\(#([^)]+)\)/g, 'url(#@@$1)')
    .replace(
      /(xlink:)?href="#([^"]+)"/g,
      (_m, x: string | undefined, id: string) => `${x ?? ''}href="#@@${id}"`,
    );
  const fills = [...inner.matchAll(/\bfill="([^"]*)"/g)].map((m) => m[1]!);
  const gradient = /url\(#|<linearGradient|<radialGradient/i.test(inner);
  const colored = fills.some((f) => f !== 'none' && f !== 'currentColor' && !isDark(f));
  const mono = !gradient && !colored;
  if (mono) {
    inner = `<g fill="@@FILL@@">${inner.replace(/\sfill="(?!none)[^"]*"/g, '')}</g>`;
  }
  return { mono, viewBox, svg: inner };
}

function sheet(icons: [string, Icon][], fill: string, background: string, ink: string): string {
  const columns = 12;
  const cell = 104;
  const rows = Math.ceil(icons.length / columns);
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * cell}" height="${rows * cell}" viewBox="0 0 ${columns * cell} ${rows * cell}">`,
    `<rect width="100%" height="100%" fill="${background}"/>`,
  ];
  icons.forEach(([folder, icon], n) => {
    const x = (n % columns) * cell + 20;
    const y = Math.floor(n / columns) * cell + 8;
    const body = icon.svg.replaceAll('@@FILL@@', fill).replaceAll('@@', `i${n}-`);
    parts.push(
      `<svg x="${x}" y="${y}" width="64" height="64" viewBox="${icon.viewBox}">${body}</svg>`,
      `<text x="${x + 32}" y="${y + 84}" font-size="10" font-family="sans-serif" text-anchor="middle" fill="${ink}">${folder}${icon.mono ? '*' : ''}</text>`,
    );
  });
  parts.push('</svg>');
  return parts.join('');
}

async function main(): Promise<void> {
  const baked: [string, Icon][] = [];
  const missing: Record<string, string> = {};
  for (const [folder] of TECH_NAMES) {
    let result: Icon | string = 'not found on Devicon';
    for (const variant of VARIANTS) {
      try {
        const svg = await fetchSvg(folder, variant);
        if (!svg) continue;
        result = clean(svg);
        if (typeof result !== 'string') break;
      } catch (error) {
        result = (error as Error).message;
      }
    }
    if (typeof result === 'string') missing[folder] = result;
    else baked.push([folder, result]);
  }

  const entries = baked.map(
    ([folder, icon]) =>
      `  ${JSON.stringify(folder)}: { mono: ${icon.mono}, viewBox: ${JSON.stringify(icon.viewBox)}, svg: ${JSON.stringify(icon.svg)} },`,
  );
  await writeFile(
    OUTPUT,
    `// Generated by scripts/bake-tech-icons.ts. Do not edit by hand.
//
// Logos from Devicon (https://devicon.dev, https://github.com/devicons/devicon, MIT), version
// ${DEVICON_VERSION}. The logos themselves are trademarks of their owners.
//
// Each logo is plain shapes only. In \`svg\`, "@@" in an id is replaced with a prefix that is unique
// to each place the logo is drawn, and in a logo marked \`mono\` (one flat dark colour) "@@FILL@@"
// is replaced with the colour to draw it in.

export interface TechIcon {
  mono: boolean;
  viewBox: string;
  svg: string;
}

export const techIcons: Record<string, TechIcon> = {
${entries.join('\n')}
};
`,
  );
  await mkdir(dirname(REPORT), { recursive: true });
  await writeFile(
    join(dirname(REPORT), 'tech-dark.png'),
    new Resvg(sheet(baked, '#e6edf3', '#0d1117', '#8b9bb0')).render().asPng(),
  );
  await writeFile(
    join(dirname(REPORT), 'tech-light.png'),
    new Resvg(sheet(baked, '#1f2328', '#ffffff', '#57606a')).render().asPng(),
  );
  await writeFile(
    REPORT,
    `${JSON.stringify({ version: DEVICON_VERSION, baked: baked.map(([f, i]) => (i.mono ? `${f} (mono)` : f)), missing }, null, 2)}\n`,
  );
  console.log(`baked ${baked.length} logos (${baked.filter(([, i]) => i.mono).length} one-colour)`);
  console.log(
    'missing:',
    Object.entries(missing)
      .map(([f, why]) => `${f} (${why})`)
      .join(', ') || 'none',
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
