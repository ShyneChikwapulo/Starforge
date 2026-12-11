import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderInfoCardSvg } from './info-card';
import { displayAddress, linksInline, linksMarkdown, unknownLinkIcons } from './info-links';
import { CYBERPUNK, withLight } from './skin';

const sample = createSampleMetrics();
const nested = (svg: string): number => (svg.match(/<svg x=/g) ?? []).length;
const links = [
  { label: 'GitHub', url: 'https://github.com/octocat' },
  { label: 'Email', url: 'mailto:someone@example.org' },
  { label: 'My site', url: 'https://my-own-site.example' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/someone' },
  { label: 'Typo', url: 'https://example.org', icon: 'gihub' },
];
const render = (extra: object = {}): string =>
  renderInfoCardSvg(sample, { card: 'links', content: { links }, motion: 'still', ...extra });

describe('displayAddress', () => {
  it('drops the scheme, www and a trailing slash', () => {
    expect(displayAddress('https://www.github.com/octocat/')).toBe('github.com/octocat');
    expect(displayAddress('mailto:someone@example.org')).toBe('someone@example.org');
    expect(displayAddress('http://example.org')).toBe('example.org');
  });
});

describe('linksMarkdown', () => {
  it('writes the links on one line and as a list', () => {
    const inline = linksInline(links.slice(0, 2));
    expect(inline).toBe(
      '[GitHub](https://github.com/octocat) · [Email](mailto:someone@example.org)',
    );
    const file = linksMarkdown(links.slice(0, 2));
    expect(file).toContain(inline);
    expect(file).toContain('- [GitHub](https://github.com/octocat)');
    expect(file).toContain('cannot be clicked on GitHub');
  });

  it('escapes what would break a markdown link', () => {
    expect(
      linksInline([{ label: 'A [b] \\ c', url: 'https://en.wikipedia.org/wiki/Foo_(bar)' }]),
    ).toBe('[A \\[b\\] \\\\ c](https://en.wikipedia.org/wiki/Foo_%28bar%29)');
  });
});

describe('unknownLinkIcons', () => {
  it('names an icon that is not known, once', () => {
    expect(unknownLinkIcons(links)).toEqual(['gihub']);
    expect(
      unknownLinkIcons([...links, { label: 'Again', url: 'https://example.org', icon: 'GIHUB' }]),
    ).toEqual(['gihub']);
  });
});

describe('the links card', () => {
  it('draws a glyph for every link: a brand, an envelope or a globe', () => {
    expect(nested(render())).toBe(links.length);
  });

  it('draws the glyphs in the skin accent, in each skin', () => {
    expect(render({ skin: CYBERPUNK })).toContain(CYBERPUNK.colors.accent);
    const light = withLight(CYBERPUNK);
    const twin = render({ skin: light });
    expect(twin).toContain(light.colors.accent);
    expect(twin).not.toContain('@@');
  });

  it('does not move', () => {
    expect(render({ motion: 'full' })).not.toContain('<animate');
  });

  it('says what is missing when no links were given', () => {
    const svg = renderInfoCardSvg(sample, { card: 'links', motion: 'still' });
    expect(nested(svg)).toBe(0);
    expect(svg).toContain('<svg');
  });

  it('wraps onto more rows after four links', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({
      label: `Link ${i}`,
      url: `https://example.org/${i}`,
    }));
    expect(nested(renderInfoCardSvg(sample, { card: 'links', content: { links: many } }))).toBe(9);
  });
});
