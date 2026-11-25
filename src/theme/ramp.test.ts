import { describe, expect, it } from 'vitest';
import { hardnessColor, RAMP_STOPS } from './ramp';

describe('hardness ramp', () => {
  it('hits the three identity stops', () => {
    for (const s of RAMP_STOPS) expect(hardnessColor(s.hrc)).toBe(s.hex);
  });
  it('clamps outside 20-65 HRC', () => {
    expect(hardnessColor(70)).toBe('#2E2A7A');
    expect(hardnessColor(10)).toBe('#D8B36A');
  });
  it('gives a valid colour between stops', () => {
    for (let h = 20; h <= 65; h += 0.5) expect(hardnessColor(h)).toMatch(/^#[0-9A-F]{6}$/);
  });
});
