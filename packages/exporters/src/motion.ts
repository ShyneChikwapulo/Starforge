/**
 * How much a card moves. An animated SVG image is repainted as a whole, again and again, while
 * anything in it moves, and each piece of a README page does so on its own clock, so a page of
 * lively pieces adds up to a lot of CPU. The modes trade motion for cost:
 *
 *   full   the original smooth motion, on every piece
 *   calm   the hero, the profile card and the presets keep moving, in a few coarse steps a second
 *          on one shared beat; the rails, the info cards, the dividers and the footers are still
 *   still  nothing moves (a preset's own animated picture still plays: it is the content)
 */
export const MOTION_MODES = ['full', 'calm', 'still'] as const;
export type MotionMode = (typeof MOTION_MODES)[number];
