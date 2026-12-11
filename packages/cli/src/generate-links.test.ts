import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { generate } from './generate';
import { publishedPaths } from './outputs';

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
  const cwd = await mkdtemp(join(tmpdir(), 'sf-links-'));
  return generate({ config: parseConfig({ ...base, ...extra }), metrics, cwd });
};
const links = [
  { label: 'GitHub', url: 'https://github.com/octocat' },
  { label: 'Email', url: 'mailto:someone@example.org' },
];

describe('the links card in a run', () => {
  it('draws the card, writes links.md and publishes it', async () => {
    const result = await run({ infoCards: ['links'], links });
    const svg = await readFile(result.infoCards![0]!, 'utf8');
    expect(result.infoCards![0]).toMatch(/links-card\.svg$/);
    expect((svg.match(/<svg x=/g) ?? []).length).toBe(2);
    expect(result.linksFile).toMatch(/links\.md$/);
    expect(await readFile(result.linksFile!, 'utf8')).toContain(
      '[GitHub](https://github.com/octocat)',
    );
    expect(publishedPaths(result)).toContain(result.linksFile);
    expect(result.warnings).toEqual([]);
  });

  it('warns about an icon it does not know, and still draws the link', async () => {
    const result = await run({
      infoCards: ['links'],
      links: [{ label: 'GitHub', url: 'https://github.com/octocat', icon: 'gihub' }],
    });
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings![0]).toContain('gihub');
  });

  it('writes links.md even without the card', async () => {
    const result = await run({ links });
    expect(result.linksFile).toBeDefined();
    expect(result.infoCards ?? []).toEqual([]);
  });

  it('writes a light twin on a blended page that asks for both themes', async () => {
    const result = await run({ infoCards: ['links'], links, blend: true, theme: 'both' });
    expect(result.lightTwins!.some((path) => path.endsWith('links-card-light.svg'))).toBe(true);
  });
});

describe('the links in the config', () => {
  it('needs links for the card, and at least one', () => {
    expect(() => parseConfig({ ...base, infoCards: ['links'] })).toThrow(/links/);
    expect(() => parseConfig({ ...base, links: [] })).toThrow();
  });

  it('accepts only web and mail addresses', () => {
    for (const url of [
      'javascript:alert(1)',
      'github.com/octocat',
      'ftp://example.org',
      'https://a b',
      '',
    ]) {
      expect(() => parseConfig({ ...base, links: [{ label: 'X', url }] }), url).toThrow();
    }
    for (const url of ['https://example.org', 'http://example.org/a?b=c', 'mailto:a@example.org']) {
      expect(() => parseConfig({ ...base, links: [{ label: 'X', url }] }), url).not.toThrow();
    }
  });

  it('rejects an unknown key in a link', () => {
    expect(() =>
      parseConfig({ ...base, links: [{ label: 'X', url: 'https://example.org', colour: 'red' }] }),
    ).toThrow();
  });
});
