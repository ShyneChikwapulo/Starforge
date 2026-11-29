import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';

describe('the motion option', () => {
  it('is full by default, so existing output does not change', () => {
    expect(parseConfig({ username: 'octo' }).motion).toBe('full');
  });

  it('takes calm and still', () => {
    expect(parseConfig({ username: 'octo', motion: 'calm' }).motion).toBe('calm');
    expect(parseConfig({ username: 'octo', motion: 'still' }).motion).toBe('still');
  });

  it('refuses anything else', () => {
    expect(() => parseConfig({ username: 'octo', motion: 'fast' })).toThrow();
  });
});
