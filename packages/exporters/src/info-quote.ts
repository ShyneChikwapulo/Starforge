import { measureCardText } from './card-text';
import {
  CONTENT,
  PAD,
  clean,
  wrap,
  type InfoCardDef,
  type InfoCtx,
  type QuoteContent,
} from './info-kit';

/** Typographic punctuation and the plain character the card font has for it. */
const PLAIN: Readonly<Record<string, string>> = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201a': "'",
  '\u201b': "'",
  '\u2032': "'",
  '\u201c': '"',
  '\u201d': '"',
  '\u201e': '"',
  '\u201f': '"',
  '\u2033': '"',
  '\u00ab': '"',
  '\u00bb': '"',
  '\u2010': '-',
  '\u2011': '-',
  '\u2012': '-',
  '\u2013': '-',
  '\u2212': '-',
  '\u2022': '\u00b7',
  '\u00a0': ' ',
  '\u202f': ' ',
  '\u2009': ' ',
  '\u2002': ' ',
  '\u2003': ' ',
};

/** What the card font can draw: printable ASCII, the middle dot, the em dash and the ellipsis. */
const DRAWABLE = /^[\x20-\x7e\u00b7\u2014\u2026]$/;

/** One character as the card font can draw it: "" when it cannot be drawn at all. */
function drawableForm(char: string): string {
  const plain = PLAIN[char] ?? char;
  if (DRAWABLE.test(plain)) return plain;
  const stripped = plain.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return [...stripped].every((c) => DRAWABLE.test(c)) ? stripped : '';
}

/**
 * The text as the card draws it: typographic quotes and dashes made plain, accents dropped,
 * anything the font lacks left out, and runs of white space made one space.
 */
export function drawableText(text: string): string {
  return [...text].map(drawableForm).join('').replace(/\s+/g, ' ').trim();
}

/** The characters of `text` that cannot be drawn and so are left out, each once. */
export function undrawableCharacters(text: string): string[] {
  const lost = new Set<string>();
  for (const char of text) {
    if (/\s/.test(char)) continue;
    if (drawableForm(char) === '') lost.add(char);
  }
  return [...lost];
}

/** What the user wrote for `quote`, tidied: a plain string is just the text. */
export function quoteOf(
  input: string | { text: string; author?: string | undefined; source?: string | undefined },
): QuoteContent {
  const tidy = (value: string): string => value.replace(/\s+/g, ' ').trim();
  if (typeof input === 'string') return { text: tidy(input) };
  const author = input.author ? tidy(input.author) : '';
  const source = input.source ? tidy(input.source) : '';
  return { text: tidy(input.text), ...(author ? { author } : {}), ...(source ? { source } : {}) };
}

/** The sizes the text is tried at, and the most lines it may take at each. */
const SIZES: readonly (readonly [size: number, lines: number])[] = [
  [34, 4],
  [30, 5],
  [26, 6],
  [22, 8],
  [20, 10],
];

/** The largest size at which the text fits, with the lines it breaks into. */
export function layoutQuote(text: string, width: number): { size: number; lines: string[] } {
  const spaced = drawableText(text);
  for (const [size, most] of SIZES) {
    const lines = wrap(spaced, size, 0.5, width);
    if (lines.length <= most) return { size, lines };
  }
  const [size] = SIZES[SIZES.length - 1]!;
  return { size, lines: wrap(spaced, size, 0.5, width) };
}

const TEXT_LEFT = PAD + 92;
const TEXT_WIDTH = CONTENT - 92 - 24;

/** A quote you chose, set large. */
export const quoteCard: InfoCardDef = {
  id: 'quote',
  title: 'Quote',
  subtitle: (m) => `@${clean(m.user.login)} \u00b7 CHOSEN BY YOU`,
  chips: () => [],
  legend: () => 'A quote you chose in the config, shown as you wrote it.',

  body(ctx: InfoCtx, top: number) {
    const { colors, text } = ctx;
    const quote = ctx.content.quote;
    if (!quote || drawableText(quote.text) === '') {
      return {
        parts: [
          text(PAD + CONTENT / 2, top + 60, 'NO QUOTE GIVEN', {
            size: 22,
            fill: colors.muted,
            spacing: 4,
            anchor: 'middle',
          }),
          text(PAD + CONTENT / 2, top + 92, 'SET "QUOTE" IN YOUR STARFORGE CONFIG', {
            size: 14,
            fill: colors.muted,
            spacing: 3,
            anchor: 'middle',
          }),
        ],
        height: 130,
      };
    }

    const { size, lines } = layoutQuote(quote.text, TEXT_WIDTH);
    const lineHeight = Math.round(size * 1.32);
    const parts: string[] = [text(PAD, top + 118, '"', { size: 130, fill: colors.accent })];
    lines.forEach((line, i) => {
      parts.push(
        text(TEXT_LEFT, top + 38 + i * lineHeight, line, { size, fill: colors.text, spacing: 0.5 }),
      );
    });
    let y = top + 38 + (lines.length - 1) * lineHeight;
    if (quote.author) {
      y += 42;
      parts.push(
        text(TEXT_LEFT, y, `\u2014 ${drawableText(quote.author)}`, {
          size: 20,
          fill: colors.accent,
          spacing: 1,
        }),
      );
    }
    if (quote.source) {
      y += 26;
      const source = drawableText(quote.source);
      const room = TEXT_WIDTH;
      let shown = source;
      while (shown.length > 1 && measureCardText(shown, 14, 1) > room) shown = shown.slice(0, -1);
      parts.push(
        text(TEXT_LEFT, y, shown === source ? source : `${shown}..`, {
          size: 14,
          fill: colors.muted,
          spacing: 1,
        }),
      );
    }
    return { parts, height: Math.max(130, y - top + 22) };
  },
};
