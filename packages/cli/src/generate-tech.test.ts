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
  const cwd = await mkdtemp(join(tmpdir(), 'sf-tech-'));
  return generate({ config: parseConfig({ ...base, ...extra }), metrics, cwd });
};
const nested = (svg: string): number => (svg.match(/<svg x=/g) ?? []).length;

describe('the tech card in a run', () => {
  it('draws the stack you chose and warns about a name with no logo', async () => {
    const result = await run({
      infoCards: ['tech'],
      techStack: ['Python', 'C#', 'Cobol'],
    });
    const svg = await readFile(result.infoCards![0]!, 'utf8');
    expect(result.infoCards![0]).toMatch(/tech-card\.svg$/);
    expect(nested(svg)).toBe(2);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings![0]).toContain('Cobol');
  });

  it('accepts named groups and has no warning when every name has a logo', async () => {
    const result = await run({
      infoCards: ['tech'],
      techStack: { Languages: ['Python', 'C#'], Tools: ['Git', 'Docker'] },
    });
    const svg = await readFile(result.infoCards![0]!, 'utf8');
    expect(nested(svg)).toBe(4);
    expect(result.warnings).toEqual([]);
  });

  it('writes a light twin on a blended page that asks for both themes', async () => {
    const result = await run({
      infoCards: ['tech'],
      techStack: ['Git', 'GitHub'],
      blend: true,
      theme: 'both',
    });
    expect(result.lightTwins!.some((path) => path.endsWith('tech-card-light.svg'))).toBe(true);
  });

  it('needs a stack for the card, and a non-empty one', () => {
    expect(() => parseConfig({ ...base, infoCards: ['tech'] })).toThrow(/techStack/);
    expect(() => parseConfig({ ...base, infoCards: ['tech'], techStack: [] })).toThrow();
  });
});
