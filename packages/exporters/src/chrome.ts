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
 * The open page chrome: GitHub's dark ground and nothing around it. There are no rails, caps or
 * frame, so a card has no edge to see and stacked pieces are one continuous panel. A soft haze of
 * the accent sits just inside each side and is nothing at the very edge, so it never ends in a
 * line; a faint grid keeps the HUD feel. Nothing depends on where a piece sits, so pieces join in
 * any order.
 */
function blendChrome(width: number, height: number, skin: Skin, cap: Cap): string {
  const { accent, bg } = skin.colors;
  const HAZE = 330;
  const FADE = 160;
  const haze = (id: string, x1: number, x2: number): string =>
    `<linearGradient id="${id}" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset="0.22" stop-color="${accent}" stop-opacity="0.13"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>`;
  const defs: string[] = [];
  const parts = [`<rect width="${width}" height="${height}" fill="${bg}"/>`];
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

export function chromeLayer(
  width: number,
  height: number,
  cap: Cap = 'none',
  skin: Skin = CYBERPUNK,
  motion: MotionMode = 'full',
): string {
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
