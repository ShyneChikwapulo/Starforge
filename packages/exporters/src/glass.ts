import type { Skin } from './skin';

/**
 * One frosted panel: a translucent white fill, a diagonal shine, and a border that fades from a
 * bright corner. The shine and the border are gradients that `chromeLayer` defines once for a glass
 * skin (`glassShine` and `glassBorder`, sized to each shape), so a card with many panels does not
 * carry many gradients. An image cannot blur what is behind it, so this is built, not captured.
 */
export function glassSurface(skin: Skin, x: number, y: number, w: number, h: number): string {
  const d = skin.shape(x, y, w, h);
  const fill = skin.light
    ? 'fill="#ffffff" fill-opacity="0.55"'
    : 'fill="#ffffff" fill-opacity="0.07"';
  return (
    `<path d="${d}" ${fill}/>` +
    `<path d="${d}" fill="url(#glassShine)"/>` +
    `<path d="${d}" fill="none" stroke="url(#glassBorder)" stroke-width="1"/>`
  );
}
