import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  createDefaultSkin,
  encodeApng,
  encodePng,
  encodeWebp,
  normalizeHex,
  renderCardSvg,
  renderFooterSvg,
  renderHeroSvg,
  renderInfoCardSvg,
  renderLegendSvg,
  renderLoops,
  renderPresetCardSvg,
  renderSectionSvg,
  resolveSkin,
  type Skin,
  type SkinName,
  linksInline,
  linksMarkdown,
  quoteOf,
  undrawableCharacters,
  techGroups,
  unknownLinkIcons,
  unknownTechNames,
  withBlend,
  withLight,
} from '@starforge/exporters';
import { collectMetrics, createGraphQLClient, type Metrics } from '@starforge/github-data';
import { getPreset } from '@starforge/presets';
import { presetIds, type StarforgeConfig } from './config';
import { loadHeroCharacter } from './hero-character';
import { quoteForDay } from './quotes';
import { HERO_IMAGE_WARN_BYTES, loadHeroImage } from './hero-image';
import { resolveLooks, type ThemeName } from './looks';

export interface GenerateOptions {
  config: StarforgeConfig;
  /** GitHub token. Required unless `metrics` is supplied. */
  token?: string;
  /** Skip data collection and use these metrics (offline runs and tests). */
  metrics?: Metrics;
  /** Directory that `config.outputDir` is resolved against. Default: the current directory. */
  cwd?: string;
  /** Path to libwebp's img2webp, if it is not on PATH. */
  webpBinary?: string;
}

/** The files written for one theme. */
export interface GeneratedVariant {
  theme: ThemeName;
  animation: string;
  poster: string;
  /** Present when `legend` is enabled. */
  legend?: string;
  animationBytes: number;
}

/** The files written for one preset. */
export interface GeneratedPreset {
  id: string;
  /** One variant per theme: two when `theme` is "both", otherwise one. */
  variants: GeneratedVariant[];
  /** Present when `presetCard` is enabled and the page has light twins. */
  presetCard?: string;
  presetCardLight?: string;
}

export interface GenerateResult {
  directory: string;
  /** The first preset's first variant. For a single preset and theme, that is everything. */
  animation: string;
  poster: string;
  /** Present when `saveMetrics` is enabled. */
  metrics?: string;
  /** Present when `card` is enabled. */
  card?: string;
  /** Present when `hero` is enabled. */
  hero?: string;
  /** The first preset's card. Present when `presetCard` is enabled. */
  presetCard?: string;
  /** Present when `page` is enabled and a `divider` title is set. */
  divider?: string;
  /** Present when `page` is enabled. */
  footer?: string;
  /** One per entry of `infoCards`, in order. */
  infoCards?: string[];
  /**
   * The light twins (`hero-light.svg` and so on) written beside the files above, for a page that
   * has both `blend` and `theme: "both"`: every piece's white-page version, and each preset card's.
   */
  lightTwins?: string[];
  /** Things worth telling the user, such as tech stack names that have no logo. */
  warnings?: string[];
  /** links.md: the links as markdown to paste under the links card, written when `links` is set. */
  linksFile?: string;
  /** Present when `legend` is enabled. */
  legend?: string;
  animationBytes: number;
  /** The first preset's variants, dark first. */
  variants: GeneratedVariant[];
  /** Every preset written, in the order the config lists them. */
  presets: GeneratedPreset[];
}

/**
 * Write the metrics snapshot, unless only its timestamp changed.
 * That keeps scheduled runs from producing a commit when nothing real changed.
 */
async function writeMetricsSnapshot(path: string, metrics: Metrics): Promise<void> {
  try {
    const previous = JSON.parse(await readFile(path, 'utf8')) as Metrics;
    const same =
      JSON.stringify({ ...previous, generatedAt: '' }) ===
      JSON.stringify({ ...metrics, generatedAt: '' });
    if (same) return;
  } catch {
    // No previous snapshot, or it is unreadable: write a fresh one.
  }
  await writeFile(path, `${JSON.stringify(metrics, null, 2)}\n`);
}

/** The skin before blending: the named skin, or the default skin in the user's accent colour. */
function baseSkinOf(config: StarforgeConfig): SkinName | Skin {
  return config.skinAccent ? createDefaultSkin(normalizeHex(config.skinAccent)!) : config.skin;
}

/** The skin to draw with: the base skin, blended when `blend` is on. */
function skinOf(config: StarforgeConfig): SkinName | Skin {
  const skin = baseSkinOf(config);
  return config.blend ? withBlend(resolveSkin(skin)) : skin;
}

/** The skin of the white-page twins: only a blended page that asks for both themes has them. */
function lightSkinOf(config: StarforgeConfig): Skin | undefined {
  return config.blend && config.theme === 'both'
    ? withLight(resolveSkin(baseSkinOf(config)))
    : undefined;
}

/** `hero.svg` becomes `hero-light.svg`. */
function lightPath(path: string): string {
  return path.replace(/\.svg$/, '-light.svg');
}

/** Render one preset in every look, and write its files. */
async function generatePreset(
  config: StarforgeConfig,
  id: StarforgeConfig['preset'],
  metrics: Metrics,
  looks: ReturnType<typeof resolveLooks>,
  directory: string,
  webpBinary: string | undefined,
  lightSkin: Skin | undefined,
): Promise<GeneratedPreset> {
  const preset = getPreset(id)!;
  const width = config.width ?? preset.size.width;
  const height = config.height ?? preset.size.height;
  const rendered = renderLoops(
    preset,
    metrics,
    { width, height, frames: config.frames, seed: config.seed },
    looks.map((resolved) => resolved.look),
  );

  const variants: GeneratedVariant[] = [];
  for (const [index, resolved] of looks.entries()) {
    const frames = rendered[index]!;
    const rgba = frames.map((frame) => frame.data);

    const animation =
      config.format === 'webp'
        ? await encodeWebp({
            width,
            height,
            frames: rgba,
            fps: config.fps,
            quality: config.quality,
            binary: webpBinary,
          })
        : encodeApng({ width, height, frames: rgba, fps: config.fps });
    const poster = encodePng(width, height, frames[0]!.data);

    const name = `${id}${resolved.suffix}`;
    const animationPath = join(directory, `${name}.${config.format === 'webp' ? 'webp' : 'png'}`);
    const posterPath = join(directory, `${name}-poster.png`);
    await writeFile(animationPath, animation);
    await writeFile(posterPath, poster);

    let legendPath: string | undefined;
    if (config.legend) {
      legendPath = join(directory, `${name}-legend.svg`);
      await writeFile(
        legendPath,
        renderLegendSvg(metrics, {
          width,
          caption: preset.caption,
          theme: resolved.theme,
          background: resolved.legendBackground,
        }),
      );
    }

    variants.push({
      theme: resolved.theme,
      animation: animationPath,
      poster: posterPath,
      legend: legendPath,
      animationBytes: animation.length,
    });
  }

  let presetCardPath: string | undefined;
  let presetCardLightPath: string | undefined;
  if (config.presetCard) {
    const type = config.format === 'webp' ? 'image/webp' : 'image/png';
    const cardOf = async (theme: ThemeName, skin: SkinName | Skin): Promise<string> => {
      const source = variants.find((variant) => variant.theme === theme) ?? variants[0]!;
      const animation = await readFile(source.animation);
      return renderPresetCardSvg(metrics, {
        stack: config.page ? 'none' : undefined,
        skin,
        motion: config.motion,
        preset,
        media: { href: `data:${type};base64,${animation.toString('base64')}`, width, height },
      });
    };
    presetCardPath = join(directory, `${id}-card.svg`);
    await writeFile(presetCardPath, await cardOf('dark', skinOf(config)));
    if (lightSkin) {
      presetCardLightPath = lightPath(presetCardPath);
      await writeFile(presetCardLightPath, await cardOf('light', lightSkin));
    }
  }

  return { id, variants, presetCard: presetCardPath, presetCardLight: presetCardLightPath };
}

export async function generate(options: GenerateOptions): Promise<GenerateResult> {
  const { config } = options;

  let metrics = options.metrics;
  if (!metrics) {
    if (!options.token) {
      throw new Error('GITHUB_TOKEN is required to collect data (or pass saved metrics).');
    }
    metrics = await collectMetrics({
      login: config.username,
      client: createGraphQLClient({ token: options.token }),
    });
  }

  const looks = resolveLooks(config);
  const directory = resolve(options.cwd ?? process.cwd(), config.outputDir);
  await mkdir(directory, { recursive: true });

  const lightSkin = lightSkinOf(config);
  const twins: string[] = [];
  const writePiece = async (
    path: string,
    render: (skin: SkinName | Skin) => string,
  ): Promise<void> => {
    await writeFile(path, render(skinOf(config)));
    if (lightSkin) {
      const twin = lightPath(path);
      await writeFile(twin, render(lightSkin));
      twins.push(twin);
    }
  };

  const presets: GeneratedPreset[] = [];
  for (const id of presetIds(config)) {
    presets.push(
      await generatePreset(config, id, metrics, looks, directory, options.webpBinary, lightSkin),
    );
  }
  for (const preset of presets) {
    if (preset.presetCardLight) twins.push(preset.presetCardLight);
  }

  let metricsPath: string | undefined;
  if (config.saveMetrics) {
    metricsPath = join(directory, 'metrics.json');
    await writeMetricsSnapshot(metricsPath, metrics);
  }

  let cardPath: string | undefined;
  if (config.card) {
    cardPath = join(directory, 'card.svg');
    await writePiece(cardPath, (skin) => renderCardSvg(metrics, { skin, motion: config.motion }));
  }

  const warnings: string[] = [];
  let heroPath: string | undefined;
  if (config.hero) {
    const character = config.heroCharacter
      ? await loadHeroCharacter(resolve(options.cwd ?? process.cwd(), config.heroCharacter))
      : undefined;
    const glass = resolveSkin(baseSkinOf(config)).glass === true;
    if (!glass && (config.heroImage || config.heroText)) {
      warnings.push('heroImage and heroText are drawn by the glass skin only.');
    }
    const image =
      glass && config.heroImage
        ? await loadHeroImage(resolve(options.cwd ?? process.cwd(), config.heroImage))
        : undefined;
    if (image && image.bytes > HERO_IMAGE_WARN_BYTES) {
      warnings.push(
        `heroImage is ${Math.round(image.bytes / 1024)} KB: a smaller picture will load faster.`,
      );
    }
    heroPath = join(directory, 'hero.svg');
    await writePiece(heroPath, (skin) =>
      renderHeroSvg(metrics, {
        character,
        stack: config.page ? 'top' : undefined,
        skin,
        motion: config.motion,
        portrait: image?.href,
        text: config.heroText,
      }),
    );
  }

  const techStack = config.techStack ? techGroups(config.techStack) : undefined;
  if (techStack && config.infoCards?.includes('tech')) {
    const unknown = unknownTechNames(techStack);
    if (unknown.length > 0) {
      warnings.push(`No logo for ${unknown.join(', ')}: the tech stack card draws these as text.`);
    }
  }
  const links = config.links;
  let linksFile: string | undefined;
  if (links) {
    for (const icon of unknownLinkIcons(links)) {
      warnings.push(`No glyph named "${icon}" for a link: it is drawn from its address instead.`);
    }
    linksFile = join(directory, 'links.md');
    await writeFile(linksFile, linksMarkdown(links));
    if (config.infoCards?.includes('links')) {
      console.log(
        `Starforge: links.md written. A link in an image cannot be clicked on GitHub, so paste this under the links card:\n${linksInline(links)}`,
      );
    }
  }
  const chosen =
    config.quotes !== undefined && config.infoCards?.includes('quote')
      ? await quoteForDay(
          typeof config.quotes === 'string'
            ? resolve(options.cwd ?? process.cwd(), config.quotes)
            : config.quotes,
          metrics.generatedAt,
        )
      : config.quote;
  const quote = chosen ? quoteOf(chosen) : undefined;
  if (quote && config.infoCards?.includes('quote')) {
    const lost = undrawableCharacters(`${quote.text} ${quote.author ?? ''} ${quote.source ?? ''}`);
    if (lost.length > 0) {
      warnings.push(
        `The quote has characters the card font cannot draw, so they are left out: ${lost.join(' ')}`,
      );
    }
  }
  for (const warning of warnings) console.warn(`Starforge: ${warning}`);

  const infoCardPaths: string[] = [];
  for (const id of config.infoCards ?? []) {
    const path = join(directory, `${id}-card.svg`);
    await writePiece(path, (skin) =>
      renderInfoCardSvg(metrics, {
        card: id,
        skin,
        motion: config.motion,
        stack: config.page ? 'none' : undefined,
        content: {
          ...(techStack ? { techStack } : {}),
          ...(links ? { links } : {}),
          ...(quote ? { quote } : {}),
        },
      }),
    );
    infoCardPaths.push(path);
  }

  let footerPath: string | undefined;
  let dividerPath: string | undefined;
  if (config.page) {
    footerPath = join(directory, 'footer.svg');
    await writePiece(footerPath, (skin) =>
      renderFooterSvg(metrics, { skin, motion: config.motion }),
    );
    if (config.divider) {
      dividerPath = join(directory, 'divider.svg');
      const title = config.divider;
      await writePiece(dividerPath, (skin) =>
        renderSectionSvg(title, { skin, motion: config.motion }),
      );
    }
  }

  const first = presets[0]!;
  const firstVariant = first.variants[0]!;
  return {
    directory,
    animation: firstVariant.animation,
    poster: firstVariant.poster,
    metrics: metricsPath,
    card: cardPath,
    hero: heroPath,
    presetCard: first.presetCard,
    divider: dividerPath,
    footer: footerPath,
    infoCards: infoCardPaths,
    lightTwins: twins,
    warnings,
    linksFile,
    legend: firstVariant.legend,
    animationBytes: firstVariant.animationBytes,
    variants: first.variants,
    presets,
  };
}
