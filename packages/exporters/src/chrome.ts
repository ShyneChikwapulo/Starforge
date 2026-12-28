import { CYBERPUNK, edgeAttrs, type Skin } from './skin';
import type { MotionMode } from './motion';

/**
 * The neon HUD's page chrome: a solid background, a faint grid, glows along the two edges, and a
 * double rail down each side with rungs between. Cards drawn with it stack into one long page.
 *
 * Everything repeats every STEP units and nothing depends on where a piece sits vertically, so
 * pieces whose heights are multiples of STEP join without a seam, in any order. The first piece
 * of a stack takes a top cap, the last a bottom cap, and the rest none.
 */

export type Cap = 'top' | 'bottom' | 'both' | 'none';

export const STEP = 60;
const OUTER = 14;
const INNER = 28;
const CUT = 44;

/** The rails' slow pulse: every piece of a stack would otherwise run it on its own clock. */
const RAIL_PULSE_STYLE =
  '<style>.rail-pulse{animation:railpulse 2.6s ease-in-out infinite}@keyframes railpulse{0%,100%{opacity:1}50%{opacity:.55}}@media (prefers-reduced-motion:reduce){.rail-pulse{animation:none}}</style>';

/**
 * The calm page chrome: a flat background and a single thin border down each side, with rounded
 * caps at the ends. It uses the same 14-unit rail as the neon chrome, so pieces still join.
 */
function calmChrome(width: number, height: number, cap: Cap, skin: Skin): string {
  const top = cap === 'top' || cap === 'both';
  const bottom = cap === 'bottom' || cap === 'both';
  const inset = 14;
  const r = 12;
  const right = width - inset;
  const start = top ? inset + r : 0;
  const end = bottom ? height - inset - r : height;
  const edge = edgeAttrs(skin, 1);
  const parts = [
    `<rect width="${width}" height="${height}" fill="${skin.colors.bg}"/>`,
    `<path d="M${inset},${start} V${end} M${right},${start} V${end}" fill="none" ${edge}/>`,
  ];
  if (top) {
    parts.push(
      `<path d="M${inset},${inset + r} A${r},${r} 0 0 1 ${inset + r},${inset} H${right - r} A${r},${r} 0 0 1 ${right},${inset + r}" fill="none" ${edge}/>`,
    );
  }
  if (bottom) {
    parts.push(
      `<path d="M${inset},${height - inset - r} A${r},${r} 0 0 0 ${inset + r},${height - inset} H${right - r} A${r},${r} 0 0 0 ${right},${height - inset - r}" fill="none" ${edge}/>`,
    );
  }
  return parts.join('\n');
}

/**
 * The open page chrome: no ground at all, so the page shows through in whatever colour it is, on any
 * device. There are no rails, caps or frame, so a card has no edge to see and stacked pieces are one
 * continuous panel. A soft haze of
 * the accent sits just inside each side and is nothing at the very edge, so it never ends in a
 * line; a faint grid keeps the HUD feel. Nothing depends on where a piece sits, so pieces join in
 * any order.
 */
function blendChrome(width: number, height: number, skin: Skin, cap: Cap): string {
  const { accent } = skin.colors;
  const HAZE = 330;
  const FADE = 160;
  const haze = (id: string, x1: number, x2: number): string =>
    `<linearGradient id="${id}" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset="0.22" stop-color="${accent}" stop-opacity="0.13"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>`;
  const defs: string[] = [];
  const parts: string[] = [];
  if (skin.glow) {
    defs.push(haze('blendL', 0, 1), haze('blendR', 1, 0));
    const rects = [
      `<rect width="${HAZE}" height="${height}" fill="url(#blendL)"/>`,
      `<rect x="${width - HAZE}" width="${HAZE}" height="${height}" fill="url(#blendR)"/>`,
    ];
    const fadeTop = cap === 'top' || cap === 'both';
    const fadeBottom = cap === 'bottom' || cap === 'both';
    if (fadeTop || fadeBottom) {
      // The outer end of a stack fades out over a few hundred units, so the haze does not stop at
      // the image edge; the pieces between the ends do not fade, so the stack stays seamless.
      const reach = Math.min(FADE, height / 2);
      defs.push(
        `<linearGradient id="blendFadeV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${fadeTop ? 0 : 1}"/><stop offset="${(reach / height).toFixed(4)}" stop-color="#fff"/><stop offset="${(1 - reach / height).toFixed(4)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${fadeBottom ? 0 : 1}"/></linearGradient>`,
        `<mask id="blendFade" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="url(#blendFadeV)"/></mask>`,
      );
      parts.push('<g mask="url(#blendFade)">', ...rects, '</g>');
    } else {
      parts.push(...rects);
    }
  }
  if (skin.ornaments) {
    defs.push(
      `<pattern id="grid" width="${STEP}" height="${STEP}" patternUnits="userSpaceOnUse"><path d="M${STEP},0 H0 V${STEP}" fill="none" stroke="${accent}" stroke-opacity="0.035"/></pattern>`,
    );
    parts.push(`<rect width="${width}" height="${height}" fill="url(#grid)"/>`);
  }
  return `${defs.length > 0 ? `<defs>\n${defs.join('\n')}\n</defs>\n` : ''}${parts.join('\n')}`;
}

/** The room left round a glass card's wallpaper, for its shadow and the gap between cards. */
const GLASS_MARGIN = 16;

/**
 * The glass chrome: the card's own wallpaper, a rounded rectangle with a diagonal three-stop
 * gradient, three soft glows, a hairline border and a drop shadow. It also defines the gradients
 * that `glassSurface` panels share. Glass cards float on the page with a gap between them, so
 * nothing here depends on where a card sits in a stack.
 */
function glassChrome(width: number, height: number, skin: Skin): string {
  const light = skin.light === true;
  const m = GLASS_MARGIN;
  const w = width - 2 * m;
  const h = height - 2 * m;
  const [c0, c1, c2] = light
    ? ['#eef8f5', '#e8f6f2', '#dcf3ec']
    : ['#0b1815', '#0c1e1a', '#0f2a24'];
  const glows: [string, number, number, number][] = light
    ? [
        ['#5eead4', 0.25, 0.12, 0.05],
        ['#a7f3d0', 0.35, 0.9, 0.25],
        ['#6ee7b7', 0.3, 0.6, 1.05],
      ]
    : [
        ['#2dd4bf', 0.12, 0.12, 0.05],
        ['#34d399', 0.08, 0.9, 0.25],
        ['#10b981', 0.2, 0.6, 1.05],
      ];
  const reach = Math.max(w, h) * 0.45;
  const defs = [
    `<linearGradient id="glassWall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="0.55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`,
    ...glows.map(
      ([colour, opacity], i) =>
        `<radialGradient id="glassGlow${i}"><stop offset="0" stop-color="${colour}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`,
    ),
    `<clipPath id="glassClip"><rect x="${m}" y="${m}" width="${w}" height="${h}" rx="28"/></clipPath>`,
    `<filter id="glassShadow" x="-5%" y="-10%" width="110%" height="125%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="${light ? '#134e41' : '#000000'}" flood-opacity="${light ? 0.18 : 0.45}"/></filter>`,
    `<linearGradient id="glassShine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="${light ? 0.75 : 0.16}"/><stop offset="1" stop-color="#ffffff" stop-opacity="${light ? 0.15 : 0.02}"/></linearGradient>`,
    `<linearGradient id="glassBorder" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="${light ? 1 : 0.55}"/><stop offset="0.5" stop-color="${light ? '#7ccbb8' : '#ffffff'}" stop-opacity="${light ? 0.35 : 0.08}"/><stop offset="1" stop-color="#ffffff" stop-opacity="${light ? 0.9 : 0.28}"/></linearGradient>`,
    `<pattern id="glassDots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.1" fill="${light ? '#0f766e' : '#ffffff'}" fill-opacity="${light ? 0.3 : 0.28}"/></pattern>`,
    `<radialGradient id="glassDotFade"><stop offset="0.2" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
    `<mask id="glassDotMask" maskUnits="userSpaceOnUse" x="${m}" y="${m}" width="${w}" height="${h}"><rect x="${m}" y="${m}" width="${w}" height="${h}" fill="url(#glassDotFade)"/></mask>`,
  ];
  const circles = glows.map(
    ([, , fx, fy], i) =>
      `<circle cx="${(m + w * fx).toFixed(1)}" cy="${(m + h * fy).toFixed(1)}" r="${reach.toFixed(1)}" fill="url(#glassGlow${i})"/>`,
  );
  return `<defs>
${defs.join('\n')}
</defs>
<rect x="${m}" y="${m}" width="${w}" height="${h}" rx="28" fill="url(#glassWall)" filter="url(#glassShadow)"/>
<g clip-path="url(#glassClip)">${circles.join('')}</g>
<rect x="${m}" y="${m}" width="${w}" height="${h}" fill="url(#glassDots)" mask="url(#glassDotMask)"/>
<rect x="${m}" y="${m}" width="${w}" height="${h}" rx="28" fill="none" stroke="#ffffff" stroke-opacity="${light ? 0.8 : 0.14}"/>`;
}

export function chromeLayer(
  width: number,
  height: number,
  cap: Cap = 'none',
  skin: Skin = CYBERPUNK,
  motion: MotionMode = 'full',
): string {
  if (skin.glass) return glassChrome(width, height, skin);
  if (skin.blend) return blendChrome(width, height, skin, cap);
  if (!skin.ornaments) return calmChrome(width, height, cap, skin);
  const { accent: YELLOW, bg: BG } = skin.colors;
  const top = cap === 'top' || cap === 'both';
  const bottom = cap === 'bottom' || cap === 'both';
  const right = width - OUTER;
  const rightInner = width - INNER;
  const outerStart = top ? OUTER + CUT : 0;
  const outerEnd = bottom ? height - OUTER - CUT : height;
  const innerStart = top ? INNER + CUT : 0;
  const innerEnd = bottom ? height - INNER - CUT : height;

  const rails =
    `<path d="M${OUTER},${outerStart} V${outerEnd} M${right},${outerStart} V${outerEnd}" stroke-opacity="0.55" stroke-width="1.6"/>` +
    `<path d="M${INNER},${innerStart} V${innerEnd} M${rightInner},${innerStart} V${innerEnd}" stroke-opacity="0.22" stroke-width="1"/>`;

  const caps: string[] = [];
  if (top) {
    caps.push(
      `<path d="M${OUTER},${OUTER + CUT} L${OUTER + CUT},${OUTER} H${width - OUTER - CUT} L${right},${OUTER + CUT}" stroke-opacity="0.55" stroke-width="1.6"/>`,
      `<path d="M${INNER},${INNER + CUT} L${INNER + CUT},${INNER} H${width - INNER - CUT} L${rightInner},${INNER + CUT}" stroke-opacity="0.22" stroke-width="1"/>`,
    );
  }
  if (bottom) {
    const yo = height - OUTER;
    const yi = height - INNER;
    caps.push(
      `<path d="M${OUTER},${yo - CUT} L${OUTER + CUT},${yo} H${width - OUTER - CUT} L${right},${yo - CUT}" stroke-opacity="0.55" stroke-width="1.6"/>`,
      `<path d="M${INNER},${yi - CUT} L${INNER + CUT},${yi} H${width - INNER - CUT} L${rightInner},${yi - CUT}" stroke-opacity="0.22" stroke-width="1"/>`,
    );
  }

  const rungs: string[] = [];
  const first = top ? Math.ceil((OUTER + CUT) / STEP) * STEP : 0;
  const last = bottom ? height - OUTER - CUT : height;
  for (let y = first; y < last; y += STEP) {
    rungs.push(
      `<rect x="${OUTER}" y="${y}" width="${INNER - OUTER}" height="1.6"/>`,
      `<rect x="${width - INNER}" y="${y}" width="${INNER - OUTER}" height="1.6"/>`,
    );
  }

  const bars: string[] = [];
  if (top) {
    bars.push(
      `<rect class="rail-pulse" x="92" y="9" width="240" height="7" fill="${YELLOW}" filter="url(#chromeGlow)"/>`,
    );
  }
  if (bottom) {
    bars.push(
      `<rect class="rail-pulse" x="${width - 332}" y="${height - 16}" width="240" height="7" fill="${YELLOW}" filter="url(#chromeGlow)"/>`,
    );
  }

  return `<defs>
<linearGradient id="edgeL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${YELLOW}" stop-opacity="0.16"/><stop offset="1" stop-color="${YELLOW}" stop-opacity="0"/></linearGradient>
<linearGradient id="edgeR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${YELLOW}" stop-opacity="0.16"/><stop offset="1" stop-color="${YELLOW}" stop-opacity="0"/></linearGradient>
<pattern id="grid" width="${STEP}" height="${STEP}" patternUnits="userSpaceOnUse"><path d="M${STEP},0 H0 V${STEP}" fill="none" stroke="${YELLOW}" stroke-opacity="0.035"/></pattern>
<filter id="chromeGlow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2.6" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
${motion === 'full' ? RAIL_PULSE_STYLE : ''}
<rect width="${width}" height="${height}" fill="${BG}"/>
<rect width="260" height="${height}" fill="url(#edgeL)"/>
<rect x="${width - 260}" width="260" height="${height}" fill="url(#edgeR)"/>
<rect width="${width}" height="${height}" fill="url(#grid)"/>
<g fill="none" stroke="${YELLOW}">${rails}${caps.join('')}</g>
<g fill="${YELLOW}" fill-opacity="0.4">${rungs.join('')}</g>
${bars.join('\n')}`;
}
