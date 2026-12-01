import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSampleMetrics } from '@starforge/github-data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { generate } from './generate';

const metrics = createSampleMetrics();
const small = { username: 'sample-user', width: 64, height: 32, frames: 3, format: 'apng' };
const page = {
  ...small,
  hero: true,
  page: true,
  divider: 'Test',
  infoCards: ['languages'],
};

let cwd: string;
beforeEach(async () => {
  cwd = await mkdtemp(join(tmpdir(), 'starforge-blend-'));
});
afterEach(async () => {
  await rm(cwd, { recursive: true, force: true });
});

async function pieces(extra: Record<string, unknown>): Promise<Record<string, string>> {
  const result = await generate({ config: parseConfig({ ...page, ...extra }), metrics, cwd });
  const read = (path: string | undefined): Promise<string> => readFile(path!, 'utf8');
  return {
    hero: await read(result.hero),
    languages: await read(result.infoCards?.[0]),
    divider: await read(result.divider),
    footer: await read(result.footer),
  };
}

describe('generate with blend', () => {
  it('keeps the rails and the old ground unless asked', async () => {
    const all = await pieces({});
    expect(all.divider).toContain('rail-pulse');
    expect(all.footer).not.toContain('#0d1117');
  });

  it('draws every piece of the page on GitHub dark, with no rails', async () => {
    for (const [name, svg] of Object.entries(await pieces({ blend: true }))) {
      expect(svg, name).toContain('#0d1117');
      expect(svg, name).not.toContain('rail-pulse');
    }
  });

  it('works with another skin and with an accent colour', async () => {
    const accent = await pieces({ blend: true, skin: 'default', skinAccent: '#ff2e88' });
    for (const [name, svg] of Object.entries(accent)) {
      expect(svg, name).toContain('#0d1117');
    }
    expect(accent.hero).toContain('#ff2e88');
    const sunset = await pieces({ blend: true, skin: 'sunset' });
    expect(sunset.footer).toContain('#0d1117');
    expect(sunset.footer).not.toContain('#0b081b');
  });
});
