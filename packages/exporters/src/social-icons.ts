import { socialIcons } from './social-icons-data';
import { findSocialSlug, socialLabel, socialSlugForUrl } from './social-names';
import { techKey } from './tech-names';
import type { TechIcon } from './tech-icons-data';

const glyph = (body: string): TechIcon => ({
  mono: true,
  viewBox: '0 0 24 24',
  svg: `<g fill="@@FILL@@">${body}</g>`,
});

/** An envelope: a body with a V cut out of it. Drawn for Starforge, not taken from a brand. */
export const MAIL_GLYPH: TechIcon = glyph(
  '<path fill-rule="evenodd" d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3.2 6.3 12 12.6l8.8-6.3v1.8L12 14.4 3.2 8.1z"/>',
);

/** A globe: a ring, a narrower ring and a bar across it. Drawn for Starforge. */
export const WEB_GLYPH: TechIcon = glyph(
  '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM12 3.4a8.6 8.6 0 1 0 0 17.2a8.6 8.6 0 1 0 0-17.2z"/>' +
    '<path fill-rule="evenodd" d="M12 3.4a4.3 8.6 0 1 0 0 17.2a4.3 8.6 0 1 0 0-17.2zM12 4.8a2.9 7.2 0 1 0 0 14.4a2.9 7.2 0 1 0 0-14.4z"/>' +
    '<path d="M3.4 11.3h17.2v1.4H3.4z"/>',
);

export interface LinkGlyph {
  icon: TechIcon;
  /** The glyph's key: a site, or "mail" or "web". */
  slug: string;
  kind: 'brand' | 'mail' | 'web';
  /** The brand name, or "Email" or "Website". */
  label: string;
  /** An `icon` the user wrote that Starforge does not know, so that it can be reported. */
  unknownIcon?: string;
}

const MAIL_NAMES = ['mail', 'email', 'e-mail'].map(techKey);
const WEB_NAMES = ['web', 'website', 'site', 'link', 'globe', 'homepage'].map(techKey);

const mail = (): LinkGlyph => ({ icon: MAIL_GLYPH, slug: 'mail', kind: 'mail', label: 'Email' });
const web = (): LinkGlyph => ({ icon: WEB_GLYPH, slug: 'web', kind: 'web', label: 'Website' });
const brand = (slug: string): LinkGlyph => ({
  icon: socialIcons[slug]!,
  slug,
  kind: 'brand',
  label: socialLabel(slug),
});

/**
 * The glyph for a link. An `icon` the user wrote wins; then a mailto: address is an envelope;
 * then the site is recognised from the address; anything else is a plain globe, which says
 * "website" and claims no brand. An `icon` that is not recognised is returned as `unknownIcon`.
 */
export function glyphForLink(link: { url: string; icon?: string | undefined }): LinkGlyph {
  const named = link.icon?.trim() || undefined;
  let found: LinkGlyph | undefined;
  let unknownIcon: string | undefined;
  if (named) {
    const key = techKey(named);
    const slug = findSocialSlug(named);
    if (MAIL_NAMES.includes(key)) found = mail();
    else if (WEB_NAMES.includes(key)) found = web();
    else if (slug && socialIcons[slug]) found = brand(slug);
    else unknownIcon = named;
  }
  if (!found && /^mailto:/i.test(link.url)) found = mail();
  if (!found) {
    const slug = socialSlugForUrl(link.url);
    if (slug && socialIcons[slug]) found = brand(slug);
  }
  const result = found ?? web();
  return unknownIcon ? { ...result, unknownIcon } : result;
}
