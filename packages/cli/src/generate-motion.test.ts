import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSampleMetrics } from '@starforge/github-data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { generate } from './generate';

const metrics = createSampleMetrics();
const small = { username: 'sample-user', width: 64, height: 32, frames: 3, format: 'apng' };

let cwd: string;
beforeEach(async () => {
  cwd = await mkdtemp(join(tmpdir(), 'starforge-motion-'));
});
afterEach(async () => {
  await rm(cwd, { recursive: true, force: true });
});

async function pieces(motion?: string): Promise<Record<string, string>> {
  const config = parseConfig({
    ...small,
    hero: true,
    card: true,
    page: true,
    divider: 'Test',
    infoCards: ['languages'],
    ...(motion ? { motion } : {}),
  });
  const result = await generate({ config, metrics, cwd });
  const read = (path: string | undefined): Promise<string> => readFile(path!, 'utf8');
  return {
    hero: await read(result.hero),
    card: await read(result.card),
    languages: await read(result.infoCards?.[0]),
    divider: await read(result.divider),
    footer: await read(result.footer),
  };
}

describe('generate with a motion mode', () => {
  it('animates every piece as before unless told otherwise', async () => {
    const all = await pieces();
    expect(all.hero).toContain('ease-in-out infinite');
    expect(all.languages).toContain('infinite');
    expect(all.divider).toContain('infinite');
  });

  it('calm: the hero and the profile card step, and the rest of the page is still', async () => {
    const all = await pieces('calm');
    expect(all.hero).toContain('steps(2) infinite');
    expect(all.card).toContain('steps(2) infinite');
    for (const name of ['languages', 'divider', 'footer']) {
      expect(all[name], name).not.toContain('infinite');
    }
  });

  it('still: nothing on the page animates', async () => {
    for (const [name, svg] of Object.entries(await pieces('still'))) {
      expect(svg, name).not.toContain('animation:');
    }
  });
});
