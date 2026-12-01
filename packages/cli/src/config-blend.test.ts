import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';

describe('the blend option', () => {
  it('is off by default, so existing output does not change', () => {
    expect(parseConfig({ username: 'octo' }).blend).toBe(false);
  });

  it('can be switched on', () => {
    expect(parseConfig({ username: 'octo', blend: true }).blend).toBe(true);
  });

  it('refuses anything but a boolean', () => {
    expect(() => parseConfig({ username: 'octo', blend: 'yes' })).toThrow();
  });
});
