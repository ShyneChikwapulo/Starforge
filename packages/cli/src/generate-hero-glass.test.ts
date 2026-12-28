import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSampleMetrics } from '@starforge/github-data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { generate } from './generate';

const small = { username: 'octo', width: 64, height: 32, frames: 2, format: 'apng', hero: true };
const png = Buffer.from('89504e470d0a1a0a', 'hex');

describe('the glass hero config', () => {
  const metrics = createSampleMetrics();
  let cwd: string;

  beforeEach(async () => {
    cwd = await mkdtemp(join(tmpdir(), 'starforge-glass-'));
  });
  afterEach(async () => {
    await rm(cwd, { recursive: true, force: true });
  });

  it('puts the picture and the text on the hero', async () => {
    await writeFile(join(cwd, 'me.png'), png);
    const config = parseConfig({ ...small, skin: 'glass', heroImage: 'me.png', heroText: 'Hi' });
    const result = await generate({ config, metrics, cwd });
    const svg = await readFile(result.hero!, 'utf8');
    expect(svg).toContain(`data:image/png;base64,${png.toString('base64')}`);
    expect(svg).toContain('aria-label="Hi"');
    expect(result.warnings).toEqual([]);
  });

  it('rejects a file that is not a picture', async () => {
    await writeFile(join(cwd, 'me.png'), 'not a picture');
    const config = parseConfig({ ...small, skin: 'glass', heroImage: 'me.png' });
    await expect(generate({ config, metrics, cwd })).rejects.toThrow(/PNG, JPEG or WebP/);
  });

  it('warns about a large picture', async () => {
    await writeFile(join(cwd, 'me.png'), Buffer.concat([png, Buffer.alloc(400 * 1024)]));
    const config = parseConfig({ ...small, skin: 'glass', heroImage: 'me.png' });
    const result = await generate({ config, metrics, cwd });
    expect(result.warnings?.join()).toContain('heroImage');
  });

  it('warns when the skin cannot draw them', async () => {
    const config = parseConfig({ ...small, heroText: 'Hi' });
    const result = await generate({ config, metrics, cwd });
    expect(result.warnings?.join()).toContain('glass');
  });

  it('keeps the text short', () => {
    expect(() => parseConfig({ ...small, heroText: 'a'.repeat(221) })).toThrow();
  });
});
