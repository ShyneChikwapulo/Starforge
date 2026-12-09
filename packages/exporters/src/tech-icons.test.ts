import { describe, expect, it } from 'vitest';
import { drawTechLogo, findTechLogo } from './tech-icons';
import { techIcons } from './tech-icons-data';
import { TECH_NAMES, findTechFolder, techKey } from './tech-names';

const ALLOWED = new Set([
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'polygon',
  'polyline',
  'line',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
]);

describe('tech names', () => {
  it('finds a logo by every name it is listed under', () => {
    for (const [folder, label, ...aliases] of TECH_NAMES) {
      for (const name of [folder, label, ...aliases]) {
        expect(findTechFolder(name), name).toBe(folder);
      }
    }
  });

  it('finds the names people actually write', () => {
    expect(findTechFolder('C#')).toBe('csharp');
    expect(findTechFolder('.NET')).toBe('dotnetcore');
    expect(findTechFolder('Node.js')).toBe('nodejs');
    expect(findTechFolder('SQL Server')).toBe('microsoftsqlserver');
    expect(findTechFolder('GitHub Actions')).toBe('githubactions');
    expect(findTechFolder('  vs CODE ')).toBe('vscode');
  });

  it('does not make a logo up for a name it does not know', () => {
    expect(findTechFolder('Cobol')).toBeUndefined();
    expect(findTechLogo('Cobol')).toBeUndefined();
    expect(findTechFolder('')).toBeUndefined();
  });

  it('reduces a name to its letters, digits, # and +', () => {
    expect(techKey(' C++ ')).toBe('c++');
    expect(techKey('Vue.js')).toBe('vuejs');
  });
});

describe('the baked logos', () => {
  it('has a logo for every name, and no logo for a name that is not listed', () => {
    const folders = TECH_NAMES.map((row) => row[0]);
    expect(Object.keys(techIcons).sort()).toEqual([...folders].sort());
  });

  it.each(Object.entries(techIcons))('%s is plain shapes with a usable size', (_folder, icon) => {
    expect(icon.viewBox).toMatch(/^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/);
    expect(icon.svg).not.toMatch(/<(script|style|foreignObject|image|use|text|a)[\s>/]/i);
    expect(icon.svg).not.toMatch(/javascript:|data:|\son[a-z]+=/i);
    for (const tag of icon.svg.match(/<\/?[A-Za-z][\w:-]*/g) ?? []) {
      expect(ALLOWED.has(tag.replace(/^<\/?/, '').toLowerCase()), tag).toBe(true);
    }
  });

  it.each(Object.entries(techIcons))('%s uses its placeholders correctly', (_folder, icon) => {
    if (icon.mono) {
      expect(icon.svg.startsWith('<g fill="@@FILL@@">')).toBe(true);
      const fills = [...icon.svg.matchAll(/\bfill="([^"]*)"/g)].map((m) => m[1]);
      for (const fill of fills)
        expect(['@@FILL@@', 'none'], `${_folder} has fill ${fill}`).toContain(fill);
    } else {
      expect(icon.svg).not.toContain('@@FILL@@');
    }
  });
});

describe('drawTechLogo', () => {
  it('draws a one-colour logo in the colour it is given', () => {
    const svg = drawTechLogo(techIcons['github']!, 10, 20, 40, 'a', '#123456');
    expect(svg).toContain('#123456');
    expect(svg).toContain('x="10.0" y="20.0" width="40" height="40"');
    expect(svg).not.toContain('@@');
  });

  it('keeps the ids of two copies of a logo apart', () => {
    const icon = techIcons['python']!;
    const a = drawTechLogo(icon, 0, 0, 40, 'one', '#000000');
    const b = drawTechLogo(icon, 0, 0, 40, 'two', '#000000');
    const ids = (svg: string): string[] => [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
    for (const id of ids(a)) expect(ids(b)).not.toContain(id);
    expect(a).not.toContain('@@');
  });
});
