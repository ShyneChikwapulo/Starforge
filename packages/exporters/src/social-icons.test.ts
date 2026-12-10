import { describe, expect, it } from 'vitest';
import { MAIL_GLYPH, WEB_GLYPH, glyphForLink } from './social-icons';
import { socialIcons } from './social-icons-data';
import { SOCIAL_HOSTS, SOCIAL_NAMES, findSocialSlug, socialSlugForUrl } from './social-names';

describe('the social glyph names', () => {
  it('has a glyph for every site, and no glyph for a site that is not listed', () => {
    const slugs = SOCIAL_NAMES.map((row) => row[0]);
    expect(Object.keys(socialIcons).sort()).toEqual([...slugs].sort());
  });

  it('maps every web address to a glyph that exists', () => {
    for (const [host, slug] of Object.entries(SOCIAL_HOSTS)) {
      expect(socialIcons[slug], `${host} -> ${slug}`).toBeDefined();
    }
  });

  it('finds a glyph by every name it is listed under', () => {
    for (const [slug, label, ...aliases] of SOCIAL_NAMES) {
      for (const name of [slug, label, ...aliases]) expect(findSocialSlug(name), name).toBe(slug);
    }
    expect(findSocialSlug('Twitter')).toBe('x');
    expect(findSocialSlug('dev.to')).toBe('devdotto');
  });
});

describe('the baked glyphs', () => {
  it.each(Object.entries(socialIcons))('%s is plain path data in one colour', (_slug, icon) => {
    expect(icon.mono).toBe(true);
    expect(icon.viewBox).toMatch(/^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/);
    expect(icon.svg.startsWith('<g fill="@@FILL@@">')).toBe(true);
    expect(icon.svg).not.toMatch(/<(?!\/?(g|path)[\s>/])/);
    for (const d of icon.svg.matchAll(/\sd="([^"]+)"/g)) {
      expect(d[1]).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9eE+\-., ]+$/);
    }
  });

  it('draws the two generic glyphs in one colour too', () => {
    for (const icon of [MAIL_GLYPH, WEB_GLYPH]) {
      expect(icon.svg.startsWith('<g fill="@@FILL@@">')).toBe(true);
      expect(icon.viewBox).toBe('0 0 24 24');
    }
  });
});

describe('socialSlugForUrl', () => {
  it('recognises a site from its address', () => {
    expect(socialSlugForUrl('https://github.com/someone')).toBe('github');
    expect(socialSlugForUrl('https://www.linkedin.com/in/someone')).toBe('linkedin');
    expect(socialSlugForUrl('https://x.com/someone')).toBe('x');
    expect(socialSlugForUrl('https://twitter.com/someone')).toBe('x');
    expect(socialSlugForUrl('https://someone.medium.com')).toBe('medium');
    expect(socialSlugForUrl('https://youtu.be/abc')).toBe('youtube');
    expect(socialSlugForUrl('https://scholar.google.com/citations?user=1')).toBe('googlescholar');
  });

  it('is not fooled by a look-alike address', () => {
    expect(socialSlugForUrl('https://notgithub.com/x')).toBeUndefined();
    expect(socialSlugForUrl('https://github.com.evil.io/x')).toBeUndefined();
    expect(socialSlugForUrl('https://example.org')).toBeUndefined();
    expect(socialSlugForUrl('not an address')).toBeUndefined();
  });
});

describe('glyphForLink', () => {
  it('recognises a site from its address', () => {
    const link = glyphForLink({ url: 'https://github.com/someone' });
    expect(link.kind).toBe('brand');
    expect(link.slug).toBe('github');
    expect(link.label).toBe('GitHub');
    expect(link.unknownIcon).toBeUndefined();
  });

  it('lets an icon the user wrote win over the address', () => {
    expect(glyphForLink({ url: 'https://example.org', icon: 'LinkedIn' }).slug).toBe('linkedin');
    expect(glyphForLink({ url: 'https://github.com/x', icon: 'website' }).kind).toBe('web');
  });

  it('draws an envelope for a mail address, and for the icon "email"', () => {
    expect(glyphForLink({ url: 'mailto:someone@example.org' }).kind).toBe('mail');
    expect(glyphForLink({ url: 'https://example.org', icon: 'Email' }).kind).toBe('mail');
  });

  it('draws a globe for a site it does not know, without claiming a brand', () => {
    const link = glyphForLink({ url: 'https://my-own-site.example' });
    expect(link.kind).toBe('web');
    expect(link.label).toBe('Website');
    expect(link.unknownIcon).toBeUndefined();
  });

  it('reports an icon it does not know, and still finds the site by its address', () => {
    const link = glyphForLink({ url: 'https://github.com/someone', icon: 'gihub' });
    expect(link.unknownIcon).toBe('gihub');
    expect(link.slug).toBe('github');
  });
});
