import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderInfoCardSvg } from './info-card';
import { techGroups, unknownTechNames } from './info-tech';
import { CYBERPUNK, withLight } from './skin';

const sample = createSampleMetrics();
const nested = (svg: string): number => (svg.match(/<svg x=/g) ?? []).length;
const ids = (svg: string): string[] => [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);

describe('techGroups', () => {
  it('turns a plain list into one group without a title', () => {
    expect(techGroups(['Python', ' C# ', ''])).toEqual([{ names: ['Python', 'C#'] }]);
  });

  it('keeps named groups in the order they were written, and drops empty ones', () => {
    expect(
      techGroups({ Languages: ['Python'], Nothing: ['', ' '], Tools: ['Git', 'Docker'] }),
    ).toEqual([
      { title: 'Languages', names: ['Python'] },
      { title: 'Tools', names: ['Git', 'Docker'] },
    ]);
  });
});

describe('unknownTechNames', () => {
  it('lists each name without a logo once, as it was written', () => {
    const groups = techGroups({ A: ['Python', 'Cobol', 'EF Core'], B: ['cobol', 'Git'] });
    expect(unknownTechNames(groups)).toEqual(['Cobol', 'EF Core']);
  });

  it('has none when every name has a logo', () => {
    expect(unknownTechNames(techGroups(['C#', '.NET', 'SQL Server']))).toEqual([]);
  });
});

describe('the tech card', () => {
  const groups = techGroups({
    Languages: ['C#', 'Python', 'Dart'],
    Tools: ['Git', 'GitHub', 'Docker', 'Cobol'],
  });
  const render = (extra: object = {}): string =>
    renderInfoCardSvg(sample, {
      card: 'tech',
      content: { techStack: groups },
      motion: 'still',
      ...extra,
    });

  it('draws a logo for every name that has one, and none for the rest', () => {
    expect(nested(render())).toBe(6);
  });

  it('keeps every id on the page unique', () => {
    const all = ids(render());
    expect(new Set(all).size).toBe(all.length);
  });

  it('draws one-colour logos in the skin text colour, in each skin', () => {
    const dark = render({ skin: CYBERPUNK });
    expect(dark).toContain(CYBERPUNK.colors.text);
    const light = withLight(CYBERPUNK);
    const twin = render({ skin: light });
    expect(twin).toContain(light.colors.text);
    expect(twin).not.toContain('@@');
  });

  it('does not move', () => {
    expect(render({ motion: 'full' })).not.toContain('<animate');
  });

  it('says what is missing when no stack was given, and draws no logo', () => {
    const svg = renderInfoCardSvg(sample, { card: 'tech', motion: 'still' });
    expect(nested(svg)).toBe(0);
    expect(svg).toContain('<svg');
  });

  it('wraps a long group onto more rows', () => {
    const many = techGroups([
      'Python',
      'C#',
      'Dart',
      'Git',
      'Docker',
      'React',
      'Rust',
      'Go',
      'Ruby',
      'PHP',
    ]);
    const one = renderInfoCardSvg(sample, {
      card: 'tech',
      content: { techStack: many.slice(0, 1) },
    });
    expect(nested(one)).toBe(10);
  });
});
