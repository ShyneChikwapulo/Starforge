import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { indexForDay, quoteForDay } from './quotes';

describe('the daily quote', () => {
  it('shows every entry once before repeating', () => {
    for (const length of [1, 2, 8, 100, 365]) {
      const seen = new Set(Array.from({ length }, (_, day) => indexForDay(20000 + day, length)));
      expect(seen.size).toBe(length);
    }
  });

  it('is the same all day and changes the next', async () => {
    const list = [{ text: 'a' }, { quote: 'b' }];
    const morning = await quoteForDay(list, '2026-12-28T01:00:00Z');
    expect(await quoteForDay(list, '2026-12-28T23:00:00Z')).toEqual(morning);
    expect(await quoteForDay(list, '2026-12-29T01:00:00Z')).not.toEqual(morning);
  });

  it('reads a file, and says what is wrong with a bad one', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'starforge-quotes-'));
    const path = join(cwd, 'quotes.json');
    await writeFile(path, JSON.stringify([{ quote: 'a', author: 'b' }]));
    expect(await quoteForDay(path, '2026-12-28T00:00:00Z')).toEqual({ text: 'a', author: 'b' });
    await writeFile(path, JSON.stringify([{ author: 'b' }]));
    await expect(quoteForDay(path, '2026-12-28T00:00:00Z')).rejects.toThrow(/needs "text"/);
    await rm(cwd, { recursive: true, force: true });
  });

  it('lets a list stand in for a single quote', () => {
    const config = { username: 'octo', infoCards: ['quote'], quotes: 'quotes.json' };
    expect(() => parseConfig(config)).not.toThrow();
  });
});
