import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { generate } from './generate';

const metrics = createSampleMetrics();
const base = {
  username: 'sample-user',
  preset: 'tunnel',
  width: 64,
  height: 32,
  frames: 3,
  format: 'apng',
  legend: false,
  saveMetrics: false,
};
const run = async (extra: object) => {
  const cwd = await mkdtemp(join(tmpdir(), 'sf-quote-'));
  return generate({ config: parseConfig({ ...base, ...extra }), metrics, cwd });
};

describe('the quote card in a run', () => {
  it('draws the card from a string and from an object, with no warning', async () => {
    for (const quote of [
      'Small steps.',
      { text: 'Small steps.', author: 'Me', source: 'My notes' },
    ]) {
      const result = await run({ infoCards: ['quote'], quote });
      expect(result.infoCards![0]).toMatch(/quote-card\.svg$/);
      expect(await readFile(result.infoCards![0]!, 'utf8')).toContain('<svg');
      expect(result.warnings).toEqual([]);
    }
  });

  it('warns about characters the card font cannot draw', async () => {
    const result = await run({ infoCards: ['quote'], quote: 'Hello \ud83d\ude00 \u6f22' });
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings![0]).toContain('\ud83d\ude00');
  });

  it('writes a light twin on a blended page that asks for both themes', async () => {
    const result = await run({
      infoCards: ['quote'],
      quote: 'Small steps.',
      blend: true,
      theme: 'both',
    });
    expect(result.lightTwins!.some((path) => path.endsWith('quote-card-light.svg'))).toBe(true);
  });
});

describe('the quote in the config', () => {
  it('needs a quote for the card', () => {
    expect(() => parseConfig({ ...base, infoCards: ['quote'] })).toThrow(/quote/);
  });

  it('accepts a string or an object, and rejects the rest', () => {
    expect(() => parseConfig({ ...base, quote: 'Small steps.' })).not.toThrow();
    expect(() =>
      parseConfig({ ...base, quote: { text: 'A', author: 'B', source: 'C' } }),
    ).not.toThrow();
    expect(() => parseConfig({ ...base, quote: '' })).toThrow();
    expect(() => parseConfig({ ...base, quote: 'x'.repeat(401) })).toThrow();
    expect(() => parseConfig({ ...base, quote: { text: 'A', colour: 'red' } })).toThrow();
    expect(() => parseConfig({ ...base, quote: { author: 'B' } })).toThrow();
  });
});
