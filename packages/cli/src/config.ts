import { readFile } from 'node:fs/promises';
import { PRESET_IDS } from '@starforge/presets';
import { INFO_CARD_IDS, MOTION_MODES, SKIN_NAMES, accentProblem } from '@starforge/exporters';
import { z } from 'zod';
import { QuoteList } from './quotes';

export const ConfigSchema = z
  .strictObject({
    /** GitHub login to visualise. */
    username: z.string().min(1),
    preset: z.enum(PRESET_IDS).default('galaxy'),
    /**
     * Several presets in one run: each is drawn from the same data with the same look, and its
     * files are named after it. Takes the place of `preset`, which is ignored when this is set.
     */
    presets: z.array(z.enum(PRESET_IDS)).min(1).optional(),
    /** Where generated files are written, relative to the working directory. */
    outputDir: z.string().min(1).default('starforge'),
    format: z.enum(['webp', 'apng']).default('webp'),
    width: z.number().int().min(32).max(1600).optional(),
    height: z.number().int().min(32).max(1000).optional(),
    /** Frames in the loop. */
    frames: z.number().int().min(2).max(240).default(60),
    fps: z.number().min(1).max(60).default(15),
    /** Lossy WebP quality, 0 to 100. */
    quality: z.number().min(0).max(100).default(80),
    /** Glow strength; 0 turns bloom off. */
    bloom: z.number().min(0).max(3).default(0.9),
    seed: z.number().int().default(1),
    /** Also write a metrics.json snapshot next to the assets. */
    saveMetrics: z.boolean().default(true),
    /** Also write <preset>-legend.svg, a caption strip that spells out the data. */
    legend: z.boolean().default(true),
    /** Also write card.svg, a neon HUD profile card with your headline numbers. */
    card: z.boolean().default(false),
    /** Also write hero.svg, a large neon HUD banner and profile card in one. */
    hero: z.boolean().default(false),
    /**
     * A folder, relative to the working directory, holding the hero card's animated character:
     * a horizontal strip `sprite.webp` (or `sprite.png`) and a `meta.json`. Left out, the card
     * has no character.
     */
    heroCharacter: z.string().min(1).optional(),
    /** A portrait (PNG, JPEG or WebP), relative to the working directory. Glass skin only. */
    heroImage: z.string().min(1).optional(),
    /** Your own sentence for the hero, in place of the one built from data. Glass skin only. */
    heroText: z.string().min(1).max(220).optional(),
    /** Also write <preset>-card.svg: the animation inside a neon HUD card with its legend. */
    presetCard: z.boolean().default(false),
    /**
     * Draw the hero and preset cards as pieces of one stacked page, with continuous rails instead
     * of closed frames, and also write footer.svg to finish the stack.
     */
    page: z.boolean().default(false),
    /** With `page`: also write divider.svg, a section heading with this title. */
    divider: z.string().min(1).optional(),
    /**
     * The look of every card: its colours and the shape of its panels. `cyberpunk` is the
     * original yellow-on-black look. Not to be confused with `theme`, which is about light and dark
     * pages for the 3D presets.
     */
    skin: z.enum(SKIN_NAMES).default('cyberpunk'),
    /**
     * The accent colour of the "default" skin, as "#rrggbb" or "#rgb": its bars, rings and heatmap
     * steps. The cyberpunk skin keeps its own colours, so this needs `skin: "default"`.
     */
    skinAccent: z.string().optional(),
    /**
     * How much the cards move. "full" is the original smooth motion. "calm" keeps the hero, the
     * profile card and the presets moving in a few coarse steps a second and stills everything
     * else, which costs far less CPU on a page of many pieces. "still" stops all motion.
     */
    motion: z.enum(MOTION_MODES).default('full'),
    /**
     * Draw on GitHub's own dark ground with no border, rails or frame, so that the cards melt into
     * a dark README and a stacked page is one continuous panel. Off by default.
     */
    blend: z.boolean().default(false),
    /**
     * Info cards to draw: plain cards of numbers, bars and grids, such as "languages" and
     * "heatmap". Each is written as <id>-card.svg.
     */
    infoCards: z.array(z.enum(INFO_CARD_IDS)).optional(),
    /**
     * The links the "links" card shows: a label, an address that starts with https://, http:// or
     * mailto:, and, when Starforge cannot tell the site from the address, an icon name such as
     * "github" or "email". The same links are written to links.md, because a link inside an image
     * cannot be clicked on GitHub.
     */
    links: z
      .array(
        z
          .object({
            label: z.string().min(1),
            url: z
              .string()
              .regex(
                /^(https?:\/\/[^\s]+|mailto:[^\s]+)$/i,
                'a link must start with https://, http:// or mailto: and have no spaces',
              ),
            icon: z.string().min(1).optional(),
          })
          .strict(),
      )
      .min(1)
      .optional(),
    /**
     * The quote the "quote" card shows: some text, or the text with an author and a source. It is
     * drawn in mixed case; typographic quotes become plain ones, accents are dropped, and
     * characters the card font has no glyph for are left out, with a warning.
     */
    /**
     * A list for the "quote" card, one entry a day: the entries, or the path of a JSON file
     * holding them. Takes the place of "quote".
     */
    quotes: z.union([z.string().min(1), QuoteList]).optional(),
    quote: z
      .union([
        z.string().min(1).max(400),
        z
          .object({
            text: z.string().min(1).max(400),
            author: z.string().min(1).max(80).optional(),
            source: z.string().min(1).max(120).optional(),
          })
          .strict(),
      ])
      .optional(),
    /**
     * The technologies the "tech" card shows: a list of names such as ["Python", "C#", ".NET"], or
     * named groups such as { "Languages": ["C#"], "Tools": ["Git"] }. It is a list you chose, not
     * something measured from your code.
     */
    techStack: z
      .union([
        z.array(z.string().min(1)).min(1),
        z.record(z.string().min(1), z.array(z.string().min(1)).min(1)),
      ])
      .optional(),
    /**
     * "dark" is the original look. "light" is drawn for white pages. "both" writes the dark set
     * and a second set named with "-light", so a README can pick one with a <picture> element.
     */
    theme: z.enum(['dark', 'light', 'both']).default('dark'),
    /**
     * The page colour the images are drawn on. "github" uses GitHub's default page colours,
     * #0d1117 for the dark set and #ffffff for the light set, which blends in on those themes and
     * keeps files small. "transparent" blends in on every theme but makes the files several times
     * larger. Or give a colour as "#rrggbb". Left out, a plain "dark" run keeps its original navy
     * and every other run uses "github".
     */
    background: z
      .union([z.literal('github'), z.literal('transparent'), z.string().regex(/^#[0-9a-fA-F]{6}$/)])
      .optional(),
  })
  .refine(
    (config) =>
      config.theme !== 'both' ||
      config.background === undefined ||
      config.background === 'github' ||
      config.background === 'transparent',
    {
      message:
        'theme "both" paints two sets, so "background" must be "github", "transparent" or left out, not one colour',
      path: ['background'],
    },
  )
  .refine((config) => !config.presetCard || config.theme !== 'light', {
    message: 'presetCard draws on a dark card, so theme must be "dark" or "both"',
    path: ['theme'],
  })
  .refine((config) => !config.page || config.theme !== 'light', {
    message: 'page draws on a dark background, so theme must be "dark" or "both"',
    path: ['theme'],
  })
  .refine(
    (config) => !config.infoCards || new Set(config.infoCards).size === config.infoCards.length,
    {
      message: 'infoCards lists the same card twice',
      path: ['infoCards'],
    },
  )
  .refine(
    (config) =>
      !config.infoCards?.includes('quote') || (config.quote ?? config.quotes) !== undefined,
    {
      message: 'the "quote" card shows your quote, so it needs "quote" or "quotes"',
      path: ['quote'],
    },
  )
  .refine((config) => !config.infoCards?.includes('links') || config.links !== undefined, {
    message: 'the "links" card shows your links, so it needs "links"',
    path: ['links'],
  })
  .refine((config) => !config.infoCards?.includes('tech') || config.techStack !== undefined, {
    message: 'the "tech" card shows your tech stack, so it needs "techStack"',
    path: ['techStack'],
  })
  .refine((config) => !config.divider || config.page, {
    message: 'divider is a piece of the page, so it needs page: true',
    path: ['divider'],
  })
  .refine((config) => !config.presets || new Set(config.presets).size === config.presets.length, {
    message: 'presets lists the same preset twice',
    path: ['presets'],
  })
  .superRefine((config, context) => {
    if (config.skinAccent === undefined) return;
    const problem =
      config.skin !== 'default'
        ? 'skinAccent recolours the "default" skin only; the other skins keep their own colours, so set skin to "default"'
        : accentProblem(config.skinAccent);
    if (problem) context.addIssue({ code: 'custom', message: problem, path: ['skinAccent'] });
  });

export type StarforgeConfig = z.infer<typeof ConfigSchema>;

/** The presets a run draws, in order: `presets` if it is set, otherwise just `preset`. */
export function presetIds(config: StarforgeConfig): StarforgeConfig['preset'][] {
  return config.presets ?? [config.preset];
}

export function parseConfig(input: unknown): StarforgeConfig {
  return ConfigSchema.parse(input);
}

export async function loadConfig(path: string): Promise<StarforgeConfig> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch {
    throw new Error(`Cannot read config file: ${path}`);
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Config file is not valid JSON: ${path}`);
  }
  return parseConfig(json);
}
