import { readFile } from 'node:fs/promises';
import { z } from 'zod';

/** One entry of a quote list. "quote" is accepted for "text", as many lists name it that way. */
const Entry = z
  .object({
    text: z.string().min(1).max(400).optional(),
    quote: z.string().min(1).max(400).optional(),
    author: z.string().min(1).max(80).optional(),
    source: z.string().min(1).max(120).optional(),
  })
  .refine((entry) => entry.text !== undefined || entry.quote !== undefined, 'needs "text"');

export const QuoteList = z.array(Entry).min(1);
export type QuoteList = z.infer<typeof QuoteList>;

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * The entry for a day. Days step through the list by a stride that shares no factor with its
 * length, so every quote is shown once before any repeats, and neighbours in a sorted list do
 * not follow each other.
 */
export function indexForDay(day: number, length: number): number {
  let stride = Math.max(1, Math.round(length * 0.618));
  while (gcd(stride, length) !== 1) stride++;
  return (day * stride) % length;
}

async function readList(path: string): Promise<QuoteList> {
  let data: unknown;
  try {
    data = JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw new Error(`Cannot read the quote list as JSON: ${path}`);
  }
  const parsed = QuoteList.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`Bad quote list ${path} at ${issue?.path.join('.')}: ${issue?.message}`);
  }
  return parsed.data;
}

/** Today's quote from a list, or from the JSON file at the path given. The day is UTC. */
export async function quoteForDay(
  quotes: string | QuoteList,
  date: string,
): Promise<{ text: string; author?: string; source?: string }> {
  const list = typeof quotes === 'string' ? await readList(quotes) : quotes;
  const day = Math.floor(Date.parse(date) / 86_400_000);
  const { text, quote, author, source } = list[indexForDay(day, list.length)]!;
  return {
    text: (text ?? quote)!,
    ...(author ? { author } : {}),
    ...(source ? { source } : {}),
  };
}
