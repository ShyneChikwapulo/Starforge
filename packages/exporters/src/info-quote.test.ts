import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { measureCardText } from './card-text';
import { renderInfoCardSvg } from './info-card';
import { drawableText, layoutQuote, quoteOf, undrawableCharacters } from './info-quote';
import { CYBERPUNK, withLight } from './skin';

const sample = createSampleMetrics();

describe('quoteOf', () => {
  it('takes a plain string as the text', () => {
    expect(quoteOf('  Small   steps,\nhonest data.  ')).toEqual({
      text: 'Small steps, honest data.',
    });
  });

  it('keeps an author and a source, and leaves out empty ones', () => {
    expect(quoteOf({ text: 'A', author: ' Me ', source: '' })).toEqual({ text: 'A', author: 'Me' });
    expect(quoteOf({ text: 'A', author: 'Me', source: 'My notes' })).toEqual({
      text: 'A',
      author: 'Me',
      source: 'My notes',
    });
  });
});

describe('drawableText', () => {
  it('makes typographic punctuation plain', () => {
    expect(drawableText('\u201cHello\u201d \u2013 it\u2019s fine')).toBe('"Hello" - it\'s fine');
  });

  it('drops accents and keeps what the font has', () => {
    expect(drawableText('Caf\u00e9 \u00b7 \u2014 \u2026')).toBe('Cafe \u00b7 \u2014 \u2026');
  });

  it('leaves out what cannot be drawn, and tidies white space', () => {
    expect(drawableText('a \ud83d\ude00   b')).toBe('a b');
  });
});

describe('undrawableCharacters', () => {
  it('names each character that will be left out, once', () => {
    expect(undrawableCharacters('a \ud83d\ude00 \ud83d\ude00 \u6f22 b')).toEqual([
      '\ud83d\ude00',
      '\u6f22',
    ]);
  });

  it('names nothing for text the card can draw after mapping', () => {
    expect(undrawableCharacters('Caf\u00e9 \u201cx\u201d \u2013 y \u2026')).toEqual([]);
  });
});

describe('layoutQuote', () => {
  it('sets a short quote large, in few lines', () => {
    const { size, lines } = layoutQuote('Small steps, honest data, no surprises.', 900);
    expect(size).toBe(34);
    expect(lines.length).toBeLessThanOrEqual(4);
  });

  it('shrinks a long quote until it fits, and never overflows a line', () => {
    const long = 'word '.repeat(75).trim();
    const { size, lines } = layoutQuote(long, 900);
    expect(size).toBeGreaterThanOrEqual(20);
    expect(size).toBeLessThan(34);
    for (const line of lines) expect(measureCardText(line, size, 0.5)).toBeLessThanOrEqual(900);
  });
});

describe('the quote card', () => {
  const content = { quote: { text: 'Small steps, honest data, no surprises.', author: 'Me' } };
  const render = (extra: object = {}): string =>
    renderInfoCardSvg(sample, { card: 'quote', content, motion: 'still', ...extra });

  it('draws in each skin, in the skin colours', () => {
    expect(render({ skin: CYBERPUNK })).toContain(CYBERPUNK.colors.accent);
    const light = withLight(CYBERPUNK);
    expect(render({ skin: light })).toContain(light.colors.accent);
  });

  it('does not move', () => {
    expect(render({ motion: 'full' })).not.toContain('<animate');
  });

  it('says what is missing when no quote was given', () => {
    const svg = renderInfoCardSvg(sample, { card: 'quote', motion: 'still' });
    expect(svg).toContain('<svg');
    expect(svg.length).toBeLessThan(render().length * 1.5);
  });

  it('copes with a quote of only characters it cannot draw', () => {
    const svg = renderInfoCardSvg(sample, {
      card: 'quote',
      content: { quote: { text: '\ud83d\ude00\ud83d\ude00' } },
    });
    expect(svg).toContain('<svg');
  });
});
