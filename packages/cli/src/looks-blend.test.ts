import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { resolveLooks } from './looks';

const rgb = (hex: string): number[] =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

describe("the ground a preset's picture is painted on", () => {
  it('is the original navy for a plain dark run', () => {
    expect(resolveLooks(parseConfig({ username: 'octo' }))[0]!.look.background).toBeUndefined();
  });

  it("is GitHub's dark when blend is on, so the picture sits on the ground of the cards", () => {
    const [dark] = resolveLooks(parseConfig({ username: 'octo', blend: true }));
    expect(dark!.look.background).toEqual(rgb('#0d1117'));
    expect(dark!.legendBackground).toBeNull();
  });

  it('is still GitHub dark and white for a run with both themes', () => {
    const [dark, light] = resolveLooks(parseConfig({ username: 'octo', theme: 'both' }));
    expect(dark!.look.background).toEqual(rgb('#0d1117'));
    expect(light!.look.background).toEqual(rgb('#ffffff'));
  });

  it('is whatever the user asked for when they name a background', () => {
    const [dark] = resolveLooks(
      parseConfig({ username: 'octo', blend: true, background: '#112233' }),
    );
    expect(dark!.look.background).toEqual(rgb('#112233'));
  });
});
