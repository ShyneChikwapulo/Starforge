/**
 * Renders the README previews from the built-in sample data, so anyone can reproduce them
 * without a token and no personal data ends up in the repository.
 *
 *   pnpm examples
 *
 * It writes <preset>.webp and <preset>-legend.svg for every preset into .starforge/examples and
 * prints the command that publishes them to the `examples` branch, which the README links to.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseConfig } from '../packages/cli/src/config';
import { generate } from '../packages/cli/src/generate';
import {
  renderCardSvg,
  renderFooterSvg,
  renderHeroSvg,
  renderInfoCardSvg,
  renderPresetCardSvg,
  renderSectionSvg,
  techGroups,
} from '../packages/exporters/src/index';
import { createSampleMetrics } from '../packages/github-data/src/index';
import { PRESET_IDS, getPreset } from '../packages/presets/src/index';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = '.starforge/examples';
const WIDTH = 480;
/** Wide banners need more pixels to stay readable. */
const WIDE_WIDTH = 900;

async function main(): Promise<void> {
  const metrics = createSampleMetrics();
  const files: string[] = [];

  for (const id of PRESET_IDS) {
    const { size } = getPreset(id)!;
    const width = size.width / size.height > 3 ? WIDE_WIDTH : WIDTH;
    const config = parseConfig({
      username: 'sample-user',
      preset: id,
      outputDir: OUTPUT_DIR,
      width,
      height: Math.round((width * size.height) / size.width),
      frames: 48,
      fps: 16,
      quality: 70,
      saveMetrics: false,
    });
    const started = Date.now();
    const result = await generate({ config, metrics, cwd: ROOT });
    files.push(`${id}.webp`, `${id}-legend.svg`);
    console.log(
      `${id}: ${(result.animationBytes / 1_000_000).toFixed(2)} MB in ${((Date.now() - started) / 1000).toFixed(1)}s`,
    );
  }

  // The profile card is a flat SVG, so it is drawn straight from the sample data.
  await mkdir(join(ROOT, OUTPUT_DIR), { recursive: true });
  await writeFile(join(ROOT, OUTPUT_DIR, 'card.svg'), renderCardSvg(metrics));
  files.push('card.svg');
  await writeFile(
    join(ROOT, OUTPUT_DIR, 'card-default.svg'),
    renderCardSvg(metrics, { skin: 'default' }),
  );
  files.push('card-default.svg');
  await writeFile(
    join(ROOT, OUTPUT_DIR, 'card-glass.svg'),
    renderCardSvg(metrics, { skin: 'glass' }),
  );
  files.push('card-glass.svg');

  // The preset cards wrap each animation, and the page pieces show how they stack.
  const frameSize = (id: string): { width: number; height: number } => {
    const { size } = getPreset(id)!;
    const width = size.width / size.height > 3 ? WIDE_WIDTH : WIDTH;
    return { width, height: Math.round((width * size.height) / size.width) };
  };
  const cardFor = async (id: string, stack?: 'none'): Promise<string> => {
    const webp = await readFile(join(ROOT, OUTPUT_DIR, `${id}.webp`));
    return renderPresetCardSvg(metrics, {
      preset: getPreset(id)!,
      stack,
      media: { href: `data:image/webp;base64,${webp.toString('base64')}`, ...frameSize(id) },
    });
  };
  const pieces: [string, string][] = [
    ['galaxy-card.svg', await cardFor('galaxy')],
    ['atom-card.svg', await cardFor('atom')],
    ['tree-page.svg', await cardFor('tree', 'none')],
    ['languages-card.svg', renderInfoCardSvg(metrics, { card: 'languages' })],
    ['heatmap-card.svg', renderInfoCardSvg(metrics, { card: 'heatmap' })],
    ['opensource-card.svg', renderInfoCardSvg(metrics, { card: 'opensource' })],
    ['rhythm-card.svg', renderInfoCardSvg(metrics, { card: 'rhythm' })],
    ['graph-card.svg', renderInfoCardSvg(metrics, { card: 'graph' })],
    [
      'tech-card.svg',
      renderInfoCardSvg(metrics, {
        card: 'tech',
        content: {
          techStack: techGroups({
            Languages: ['C#', 'Python', 'TypeScript', 'Dart'],
            Frameworks: ['.NET', 'FastAPI', 'Flutter', 'React'],
            'Data and tools': ['PostgreSQL', 'SQL Server', 'Git', 'GitHub', 'Docker', 'VS Code'],
          }),
        },
      }),
    ],
    [
      'links-card.svg',
      renderInfoCardSvg(metrics, {
        card: 'links',
        content: {
          links: [
            { label: 'GitHub', url: 'https://github.com/octocat' },
            { label: 'Portfolio', url: 'https://example.org' },
            { label: 'LinkedIn', url: 'https://www.linkedin.com/in/your-name' },
            { label: 'Email', url: 'mailto:you@example.org' },
            { label: 'YouTube', url: 'https://www.youtube.com/@your-channel' },
            { label: 'Discord', url: 'https://discord.gg/your-server' },
          ],
        },
      }),
    ],
    [
      'quote-card.svg',
      renderInfoCardSvg(metrics, {
        card: 'quote',
        content: {
          quote: { text: 'Small steps, honest data, no surprises.', author: 'Your name here' },
        },
      }),
    ],
    ['overview-card.svg', renderInfoCardSvg(metrics, { card: 'overview' })],
    ['page-divider.svg', renderSectionSvg('Presets', { subtitle: 'Four ways to see one year' })],
    ['page-footer.svg', renderFooterSvg(metrics)],
    ['hero-glass.svg', renderHeroSvg(metrics, { skin: 'glass' })],
  ];
  for (const [name, svg] of pieces) {
    await writeFile(join(ROOT, OUTPUT_DIR, name), svg);
    files.push(name);
  }

  console.log('\nPublish them to the examples branch with:\n');
  console.log(
    `GITHUB_TOKEN=$(gh auth token) GITHUB_REPOSITORY=ShyneChikwapulo/Starforge bash scripts/publish-assets.sh ${OUTPUT_DIR} examples ${files.join(' ')}`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
