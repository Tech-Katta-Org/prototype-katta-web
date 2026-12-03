import { describe, expect, it } from 'vitest';
import { parseColor } from '../src/three/palette';

describe('parseColor', () => {
  it('reads hex colours of three, six and eight digits', () => {
    expect(parseColor('#3db5ff')).toBe(0x3db5ff);
    expect(parseColor(' #FFF ')).toBe(0xffffff);
    expect(parseColor('#0f8')).toBe(0x00ff88);
    expect(parseColor('#11223344')).toBe(0x112233);
  });

  it('reads rgb() with commas or spaces', () => {
    expect(parseColor('rgb(255, 91, 79)')).toBe(0xff5b4f);
    expect(parseColor('rgb(20 19 24 / 0.35)')).toBe(0x141318);
    expect(parseColor('rgba(0, 0, 0, 0.6)')).toBe(0);
    expect(parseColor('rgb(300, 0, 0)')).toBe(0xff0000);
  });

  it('says null for everything else', () => {
    expect(parseColor('')).toBeNull();
    expect(parseColor('red')).toBeNull();
    expect(parseColor('#12')).toBeNull();
    expect(parseColor('#12345g')).toBeNull();
    expect(parseColor('color-mix(in srgb, red, blue)')).toBeNull();
  });
});
