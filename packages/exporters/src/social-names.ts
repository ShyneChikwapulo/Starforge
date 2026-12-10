import { techKey } from './tech-names';

/**
 * The sites Starforge has a glyph for: the Simple Icons name, the label, and other names people
 * write for it. Glyphs come from Simple Icons (CC0); see social-icons-data.ts.
 */
export const SOCIAL_NAMES: readonly (readonly [
  slug: string,
  label: string,
  ...aliases: string[],
])[] = [
  ['github', 'GitHub'],
  ['gitlab', 'GitLab'],
  ['bitbucket', 'Bitbucket'],
  ['linkedin', 'LinkedIn'],
  ['x', 'X', 'twitter'],
  ['instagram', 'Instagram'],
  ['youtube', 'YouTube'],
  ['facebook', 'Facebook'],
  ['discord', 'Discord'],
  ['slack', 'Slack'],
  ['telegram', 'Telegram'],
  ['whatsapp', 'WhatsApp'],
  ['signal', 'Signal'],
  ['medium', 'Medium'],
  ['devdotto', 'DEV', 'dev.to', 'devto'],
  ['hashnode', 'Hashnode'],
  ['substack', 'Substack'],
  ['reddit', 'Reddit'],
  ['stackoverflow', 'Stack Overflow'],
  ['behance', 'Behance'],
  ['dribbble', 'Dribbble'],
  ['twitch', 'Twitch'],
  ['tiktok', 'TikTok'],
  ['bluesky', 'Bluesky'],
  ['mastodon', 'Mastodon'],
  ['threads', 'Threads'],
  ['kaggle', 'Kaggle'],
  ['leetcode', 'LeetCode'],
  ['hackerrank', 'HackerRank'],
  ['codeforces', 'Codeforces'],
  ['upwork', 'Upwork'],
  ['fiverr', 'Fiverr'],
  ['patreon', 'Patreon'],
  ['kofi', 'Ko-fi'],
  ['buymeacoffee', 'Buy Me a Coffee'],
  ['paypal', 'PayPal'],
  ['gmail', 'Gmail'],
  ['protonmail', 'Proton Mail'],
  ['googlescholar', 'Google Scholar'],
  ['orcid', 'ORCID'],
  ['researchgate', 'ResearchGate'],
  ['npm', 'npm'],
  ['pypi', 'PyPI'],
  ['docker', 'Docker Hub', 'dockerhub'],
  ['spotify', 'Spotify'],
  ['soundcloud', 'SoundCloud'],
  ['figma', 'Figma'],
  ['notion', 'Notion'],
  ['pinterest', 'Pinterest'],
  ['snapchat', 'Snapchat'],
  ['vimeo', 'Vimeo'],
  ['flickr', 'Flickr'],
  ['wechat', 'WeChat'],
  ['rss', 'RSS'],
];

/** Web addresses and the glyph they mean. A subdomain counts: user.medium.com is medium.com. */
export const SOCIAL_HOSTS: Readonly<Record<string, string>> = {
  'github.com': 'github',
  'gitlab.com': 'gitlab',
  'bitbucket.org': 'bitbucket',
  'linkedin.com': 'linkedin',
  'x.com': 'x',
  'twitter.com': 'x',
  'instagram.com': 'instagram',
  'youtube.com': 'youtube',
  'youtu.be': 'youtube',
  'facebook.com': 'facebook',
  'fb.com': 'facebook',
  'discord.gg': 'discord',
  'discord.com': 'discord',
  'slack.com': 'slack',
  't.me': 'telegram',
  'telegram.me': 'telegram',
  'telegram.org': 'telegram',
  'wa.me': 'whatsapp',
  'whatsapp.com': 'whatsapp',
  'signal.me': 'signal',
  'medium.com': 'medium',
  'dev.to': 'devdotto',
  'hashnode.dev': 'hashnode',
  'hashnode.com': 'hashnode',
  'substack.com': 'substack',
  'reddit.com': 'reddit',
  'stackoverflow.com': 'stackoverflow',
  'behance.net': 'behance',
  'dribbble.com': 'dribbble',
  'twitch.tv': 'twitch',
  'tiktok.com': 'tiktok',
  'bsky.app': 'bluesky',
  'mastodon.social': 'mastodon',
  'threads.net': 'threads',
  'kaggle.com': 'kaggle',
  'leetcode.com': 'leetcode',
  'hackerrank.com': 'hackerrank',
  'codeforces.com': 'codeforces',
  'upwork.com': 'upwork',
  'fiverr.com': 'fiverr',
  'patreon.com': 'patreon',
  'ko-fi.com': 'kofi',
  'buymeacoffee.com': 'buymeacoffee',
  'paypal.me': 'paypal',
  'paypal.com': 'paypal',
  'scholar.google.com': 'googlescholar',
  'orcid.org': 'orcid',
  'researchgate.net': 'researchgate',
  'npmjs.com': 'npm',
  'pypi.org': 'pypi',
  'hub.docker.com': 'docker',
  'spotify.com': 'spotify',
  'soundcloud.com': 'soundcloud',
  'figma.com': 'figma',
  'notion.so': 'notion',
  'pinterest.com': 'pinterest',
  'snapchat.com': 'snapchat',
  'vimeo.com': 'vimeo',
  'flickr.com': 'flickr',
  'wechat.com': 'wechat',
};

const byName = new Map<string, string>();
for (const [slug, label, ...aliases] of SOCIAL_NAMES) {
  for (const name of [slug, label, ...aliases]) {
    const key = techKey(name);
    if (key && !byName.has(key)) byName.set(key, slug);
  }
}

/** The glyph for a name people write ("GitHub", "twitter", "dev.to"), if there is one. */
export function findSocialSlug(name: string): string | undefined {
  return byName.get(techKey(name));
}

/** The glyph for a web address, by its site, or undefined for a site Starforge does not know. */
export function socialSlugForUrl(url: string): string | undefined {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return undefined;
  }
  let best: string | undefined;
  let bestLength = 0;
  for (const [site, slug] of Object.entries(SOCIAL_HOSTS)) {
    if ((host === site || host.endsWith(`.${site}`)) && site.length > bestLength) {
      best = slug;
      bestLength = site.length;
    }
  }
  return best;
}

/** The name shown for a glyph. */
export function socialLabel(slug: string): string {
  return SOCIAL_NAMES.find((row) => row[0] === slug)?.[1] ?? slug;
}
