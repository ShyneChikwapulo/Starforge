import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { CYBERPUNK } from '@starforge/exporters';
import { createSampleMetrics } from '@starforge/github-data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { generate } from './generate';
import { publishedPaths } from './outputs';

const metrics = createSampleMetrics();
const GROUND_RECT = /<rect width="1200" height="\d+" fill="#[0-9a-fA-F]{3,8}"\/>/;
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

  it('draws every piece of the page with no ground and no rails', async () => {
    for (const [name, svg] of Object.entries(await pieces({ blend: true }))) {
      expect(svg, name).not.toMatch(GROUND_RECT);
      expect(svg, name).not.toContain('rail-pulse');
    }
  });

  it('works with another skin and with an accent colour', async () => {
    const accent = await pieces({ blend: true, skin: 'default', skinAccent: '#ff2e88' });
    for (const [name, svg] of Object.entries(accent)) {
      expect(svg, name).not.toMatch(GROUND_RECT);
    }
    expect(accent.hero).toContain('#ff2e88');
  });
});

describe('generate with blend and both themes', () => {
  const both = { blend: true, theme: 'both', presetCard: true, card: true };
  const run = (extra: Record<string, unknown>) =>
    generate({ config: parseConfig({ ...page, ...extra }), metrics, cwd });

  it('writes no light twins without blend, or without both themes', async () => {
    for (const extra of [{ blend: true }, { theme: 'both' }, {}]) {
      expect((await run(extra)).lightTwins).toEqual([]);
    }
  });

  it('writes a -light twin of every piece, and the dark files keep their names', async () => {
    const result = await run(both);
    const names = result.lightTwins!.map((path) => basename(path)).sort();
    expect(names).toEqual([
      'card-light.svg',
      'divider-light.svg',
      'footer-light.svg',
      'galaxy-card-light.svg',
      'hero-light.svg',
      'languages-card-light.svg',
    ]);
    expect(basename(result.hero!)).toBe('hero.svg');
    expect(basename(result.presetCard!)).toBe('galaxy-card.svg');
  });

  it('draws the twins for a white page: purple, no yellow, no ground', async () => {
    const result = await run(both);
    for (const twin of result.lightTwins!) {
      const svg = await readFile(twin, 'utf8');
      expect(svg, basename(twin)).not.toContain(CYBERPUNK.colors.accent);
      expect(svg, basename(twin)).not.toMatch(GROUND_RECT);
    }
    const hero = await readFile(
      result.lightTwins!.find((path) => path.endsWith('hero-light.svg'))!,
      'utf8',
    );
    expect(hero).toContain('#8250df');
    expect(await readFile(result.hero!, 'utf8')).toContain(CYBERPUNK.colors.accent);
  });

  it('puts the light animation in the light preset card and the dark one in the dark card', async () => {
    const result = await run(both);
    const [dark, light] = result.presets[0]!.variants;
    const base64 = async (path: string): Promise<string> =>
      (await readFile(path)).toString('base64');
    const darkCard = await readFile(result.presetCard!, 'utf8');
    const lightCard = await readFile(result.presets[0]!.presetCardLight!, 'utf8');
    expect(darkCard).toContain(await base64(dark!.animation));
    expect(lightCard).toContain(await base64(light!.animation));
    expect(lightCard).not.toContain(await base64(dark!.animation));
  });

  it('publishes the twins with the other files', async () => {
    const result = await run(both);
    const published = publishedPaths(result);
    for (const twin of result.lightTwins!) expect(published).toContain(twin);
    expect(published).toContain(result.hero);
  });
});
