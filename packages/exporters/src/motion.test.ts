import { createSampleMetrics } from '@starforge/github-data';
import { describe, expect, it } from 'vitest';
import { renderCardSvg } from './card';
import { renderHeroSvg, type HeroCharacter } from './hero';
import { renderInfoCardSvg } from './info-card';
import { MOTION_MODES, type MotionMode } from './motion';
import { renderFooterSvg, renderSectionSvg } from './page-pieces';
import { renderPresetCardSvg } from './preset-card';

const base = createSampleMetrics();
const character: HeroCharacter = {
  href: 'data:image/png;base64,AAAA',
  frameWidth: 380,
  frameHeight: 500,
  frames: 4,
};
const preset = { id: 'atom', name: 'Atom', caption: 'Arms: languages · Stars: repositories' };
const media = { href: 'data:image/webp;base64,AAAA', width: 1280, height: 720 };

/** Every kind of piece a page is made of, drawn in the given mode. */
function pieces(motion?: MotionMode): Record<string, string> {
  return {
    hero: renderHeroSvg(base, { character, motion, stack: 'top' }),
    card: renderCardSvg(base, { motion }),
    preset: renderPresetCardSvg(base, { preset, media, motion, stack: 'none' }),
    languages: renderInfoCardSvg(base, { card: 'languages', motion, stack: 'none' }),
    heatmap: renderInfoCardSvg(base, { card: 'heatmap', motion, stack: 'none' }),
    opensource: renderInfoCardSvg(base, { card: 'opensource', motion, stack: 'none' }),
    rhythm: renderInfoCardSvg(base, { card: 'rhythm', motion, stack: 'none' }),
    divider: renderSectionSvg('Your year', { motion }),
    footer: renderFooterSvg(base, { motion }),
  };
}

const withoutStyle = (svg: string): string =>
  svg.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/\n{2,}/g, '\n');

describe('the motion modes', () => {
  it('are full, calm and still', () => {
    expect([...MOTION_MODES]).toEqual(['full', 'calm', 'still']);
  });

  it('leave every piece as it was when no mode is given', () => {
    expect(pieces()).toEqual(pieces('full'));
  });

  it.each(['calm', 'still'] as const)(
    '%s changes how a piece moves, never what it draws',
    (mode) => {
      const full = pieces('full');
      const other = pieces(mode);
      for (const name of Object.keys(full)) {
        expect(withoutStyle(other[name]!), name).toBe(withoutStyle(full[name]!));
      }
    },
  );

  it('full: every piece of a page animates on its own clock', () => {
    const quiet = Object.entries(pieces('full'))
      .filter(([, svg]) => !svg.includes('infinite'))
      .map(([name]) => name);
    expect(quiet).toEqual([]);
  });

  it('calm: only the hero, the profile card and the preset keep moving', () => {
    const moving = Object.entries(pieces('calm'))
      .filter(([, svg]) => svg.includes('infinite'))
      .map(([name]) => name)
      .sort();
    expect(moving).toEqual(['card', 'hero', 'preset']);
  });

  it('calm: every repeating motion lands on one 0.125 second beat', () => {
    const hero = pieces('calm').hero!;
    const beats: number[] = [];
    const pulse = /\.pulse\{animation:pulse ([\d.]+)s steps\((\d+)\) infinite\}/.exec(hero)!;
    beats.push(Number(pulse[1]) / 2 / Number(pulse[2]));
    for (const m of hero.matchAll(/animation:spin (\d+)s steps\((\d+)\) infinite/g)) {
      beats.push(Number(m[1]) / Number(m[2]));
    }
    const char = /\.char\{animation:char ([\d.]+)s step-end infinite\}/.exec(hero)!;
    beats.push(Number(char[1]) / 6);
    expect(beats).toHaveLength(4);
    for (const beat of beats) expect(Math.round(beat * 1000) % 125).toBe(0);
  });

  it('still: nothing animates at all', () => {
    for (const [name, svg] of Object.entries(pieces('still'))) {
      expect(svg, name).not.toContain('animation:');
      expect(svg, name).not.toContain('@keyframes');
    }
  });

  it.each(['full', 'calm'] as const)(
    '%s: motion is switched off for people who ask for less of it',
    (mode) => {
      for (const [name, svg] of Object.entries(pieces(mode))) {
        if (svg.includes('infinite')) expect(svg, name).toContain('prefers-reduced-motion');
      }
    },
  );
});

describe('the hero in calm mode', () => {
  const ticks = (svg: string): number[] => {
    const beats: number[] = [];
    const pulse = /\.pulse\{animation:pulse ([\d.]+)s steps\((\d+)\) infinite\}/.exec(svg);
    if (pulse) beats.push(Number(pulse[1]) / 2 / Number(pulse[2]));
    for (const m of svg.matchAll(/animation:spin (\d+)s steps\((\d+)\) infinite/g)) {
      beats.push(Number(m[1]) / Number(m[2]));
    }
    return beats;
  };

  it("with a character, ticks the pulse and the rings on the character's own beat", () => {
    const svg = renderHeroSvg(base, { character, motion: 'calm' });
    expect(ticks(svg)).toHaveLength(3);
    for (const beat of ticks(svg)) expect(beat).toBeCloseTo(0.125, 9);
    const faster = renderHeroSvg(base, { character: { ...character, fps: 10 }, motion: 'calm' });
    for (const beat of ticks(faster)) expect(beat).toBeCloseTo(0.1, 9);
  });

  it('without a character, keeps to a coarse beat, because nothing else repaints the card', () => {
    const svg = renderHeroSvg(base, { motion: 'calm' });
    expect(ticks(svg)).toHaveLength(3);
    for (const beat of ticks(svg)) expect(beat).toBeGreaterThanOrEqual(0.5);
  });
});
