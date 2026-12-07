/**
 * Renders the graph preset from a metrics file at three moments of its camera sway, to check the
 * bars, the colours and the framing by eye.
 *
 *   pnpm exec tsx scripts/render-graph.ts [metrics.json] [width] [height]
 *
 * Uses the sample data when no file is given, and the preset's own size when no size is. Writes
 * .starforge/graph/board.png.
 */
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng, renderLoop } from '../packages/exporters/src/index';
import { createSampleMetrics, parseMetrics } from '../packages/github-data/src/index';
import { graphPreset } from '../packages/presets/src/graph';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = join(ROOT, '.starforge', 'graph', 'board.png');

async function main(): Promise<void> {
  const [file, w, h] = process.argv.slice(2);
  const metrics = file
    ? parseMetrics(JSON.parse(readFileSync(resolve(file), 'utf8')))
    : createSampleMetrics();
  const width = w ? Number(w) : graphPreset.size.width;
  const height = h ? Number(h) : graphPreset.size.height;

  // Four frames sit at a quarter of the loop apart: the start, one extreme of the sway, the start
  // again, and the other extreme.
  const frames = renderLoop(graphPreset, metrics, { width, height, frames: 4, seed: 1 });
  const shown = [frames[0]!, frames[1]!, frames[3]!];

  const out = new Uint8Array(width * height * 4 * shown.length);
  shown.forEach((frame, i) => out.set(frame.data, i * width * height * 4));
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, encodePng(width, height * shown.length, out));
  console.log(`wrote ${OUTPUT} (${width} x ${height} per view)`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
