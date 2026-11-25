import { describe, expect, it } from 'vitest';
import { lookupFamily, lookupTable, lookupX, lookupY, monotoneEnvelope } from './interp';

describe('range-safe lookups (never extrapolate)', () => {
  const up = [[1, 10], [2, 20], [4, 30]] as const;

  it('lookupY interpolates inside and returns null with a bound outside', () => {
    expect(lookupY(up, 3).value).toBe(25);
    expect(lookupY(up, 5, 'increasing')).toEqual({ value: null, lower: 30, outOfRange: true });
    expect(lookupY(up, 0, 'increasing')).toEqual({ value: null, upper: 10, outOfRange: true });
    expect(lookupY(up, 5)).toEqual({ value: null, outOfRange: true });
  });

  it('lookupX inverts a monotone curve and bounds outside', () => {
    expect(lookupX(up, 25, 'increasing').value).toBe(3);
    expect(lookupX(up, 35, 'increasing')).toMatchObject({ value: null, lower: 4 });
    const down = [[1, 60], [2, 50], [4, 40]] as const;
    expect(lookupX(down, 45, 'decreasing').value).toBe(3);
    expect(lookupX(down, 65, 'decreasing')).toMatchObject({ value: null, upper: 1 });
  });

  it('the monotone envelope keeps the later branch so the inverse has one answer', () => {
    const dip = [[1, 0.487], [1.2, 0.456], [1.4, 0.458], [1.6, 0.489], [2, 0.6]] as const;
    const env = monotoneEnvelope(dip, 'increasing');
    expect(env.removed).toEqual([[1, 0.487]]);
    expect(env.points.map((p) => p[0])).toEqual([1.2, 1.4, 1.6, 2]);
    const j = lookupX(dip, 0.47, 'increasing');
    expect(j.value).toBeGreaterThan(1.4);
    expect(j.value).toBeLessThan(1.6);
  });

  it('lookupTable reports the rows and refuses empty cells', () => {
    expect(lookupTable([0.4, 0.45], [0.1976, 0.209], 0.43)).toMatchObject({ rows: [0, 1] });
    expect(lookupTable([0.4, 0.45], [0.1976, 0.209], 0.43).value).toBeCloseTo(0.20444, 6);
    expect(lookupTable([0.4, 0.45], [0.1976, 0.209], 0.45)).toMatchObject({ value: 0.209, rows: [1] });
    expect(lookupTable([0.85, 0.9, 0.95], [3.55, 3.7, null], 0.92).value).toBeNull();
    expect(lookupTable([0.85, 0.9], [3.55, 3.7], 0.95).value).toBeNull();
  });

  it('interpolates between curves of a family in log10 of the parameter', () => {
    const fam = [
      { param: 1, points: [[0, 0], [10, 10]] as const },
      { param: 10, points: [[0, 0], [10, 20]] as const },
    ];
    const opts = { space: 'log10', inverse: false, trend: 'increasing', paramEffect: 'increasing' } as const;
    const r = lookupFamily(fam, Math.sqrt(10), 5, opts);
    expect(r.t).toBeCloseTo(0.5, 12);
    expect(r.value).toBeCloseTo(7.5, 12);
    expect(lookupFamily(fam, 5.5, 5, { ...opts, space: 'linear' }).value).toBeCloseTo(7.5, 12);
    expect(lookupFamily(fam, 20, 5, opts).value).toBeNull();
    expect(lookupFamily(fam, 1, 5, opts)).toMatchObject({ value: 5, used: [1] });
    // outside one curve: still bounded by the curve that covers the input
    const short = [
      { param: 1, points: [[0, 0], [10, 10]] as const },
      { param: 10, points: [[0, 0], [5, 10]] as const },
    ];
    expect(lookupFamily(short, 3, 8, opts)).toMatchObject({ value: null, lower: 8 });
  });
});
