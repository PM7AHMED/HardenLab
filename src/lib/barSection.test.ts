import { describe, expect, it } from 'vitest';
import { fig6_9a } from '../data/book/fig6_9a';
import { fig6_10a } from '../data/book/fig6_10a';
import { fig6_10b } from '../data/book/fig6_10b';
import { barHardness, jominyCurveFromInches, throughHardenedLimit, type JominyCurve, type Medium } from './bar';
import { barVerdict, radialSamples, sectionRing } from './barSection';
import { curveHalfMartensite, figureCurveInches } from './figureCurve';
import { lookupY, monotoneEnvelope } from './interp';
import { inchesToMm, inchesToSixteenths } from './units';

// illustrative falling Jominy curve (a test input, not data)
const falling: JominyCurve = {
  carbon: 0.4,
  points: Array.from({ length: 32 }, (_, i) => [i + 1, 20 + 40 * Math.exp(-(i + 1) / 8)] as const),
};

/** a Fig 6.9(a) book curve (0.45% C, caption p.115) as the bar page builds it */
const book = (key: string) => {
  const c = figureCurveInches(fig6_9a, key);
  return { inches: c, jominy: jominyCurveFromInches(c.points, 0.45) };
};

describe('cross-section ring', () => {
  it.each([
    ['water', 2.5],
    ['water', 3.2],
    ['oil', 1.6],
    ['oil', 1.3],
  ] as [Medium, number][])('%s, D = %s in: the ring radius is the crossing radius of barHardness', (medium, D) => {
    const p = barHardness(falling, D, medium).value!;
    const ring = sectionRing(p);
    expect(ring.rFraction).toBe(p.ring.rFraction);
    expect(ring.rIn).toBe(p.ring.rIn);
    expect(ring.rIn!).toBeCloseTo(ring.rFraction! * D / 2, 12);
    expect(ring.rMm!).toBeCloseTo(inchesToMm(ring.rIn!), 12);
    // the crossing lies between the two profile samples where the hardness falls through the 50% martensite level
    const h50 = p.hardness50M.value!;
    const s = radialSamples(p).filter((x) => x.hrc != null);
    const k = s.findIndex((x, i) => i > 0 && s[i - 1]!.hrc! < h50 && x.hrc! >= h50);
    expect(k).toBeGreaterThan(0);
    expect(ring.rFraction!).toBeGreaterThanOrEqual(s[k - 1]!.rFraction);
    expect(ring.rFraction!).toBeLessThanOrEqual(s[k]!.rFraction);
  });

  it('no ring when through-hardened or not hardened', () => {
    expect(sectionRing(barHardness(falling, 0.6, 'water').value!).rFraction).toBeNull();
    expect(sectionRing(barHardness(falling, 2.5, 'oil').value!).rFraction).toBeNull();
  });

  it('radial samples run from the centre to the surface and mark the four chart radii', () => {
    const s = radialSamples(barHardness(falling, 2.5, 'water').value!);
    expect(s).toHaveLength(41);
    expect(s[0]!.rFraction).toBe(0);
    expect(s[40]!.rFraction).toBe(1);
    expect(s.filter((x) => x.chart).map((x) => x.rFraction)).toEqual([0, 0.5, 0.75, 1]);
  });
});

describe('verdict', () => {
  it('through-hardened: depth = radius; a ring: depth = R - r50', () => {
    const a = barVerdict(barHardness(falling, 0.6, 'water').value!);
    expect(a.through).toBe(true);
    expect(a.depthIn).toBeCloseTo(0.3, 12);
    const p = barHardness(falling, 2.5, 'water').value!;
    const b = barVerdict(p);
    expect(b.through).toBe(false);
    expect(b.depthIn!).toBeCloseTo(1.25 - p.ring.rIn!, 12);
    expect(b.depthMm!).toBeCloseTo(inchesToMm(b.depthIn!), 12);
    expect(barVerdict(barHardness(falling, 2.5, 'oil').value!).depthIn).toBe(0);
    expect(b.provenance[0]!.badge).toBe('computed');
  });

  it.each([
    ['1045', 'water'],
    ['1045', 'oil'],
    ['5145', 'oil'],
  ] as [string, Medium][])('AISI %s in %s: the verdict flips at the diameter whose centre cools like J50', (key, medium) => {
    const { inches, jominy } = book(key);
    const limit = throughHardenedLimit(jominy, medium);
    const D = limit.value!;
    expect(D).not.toBeNull();
    expect(barVerdict(barHardness(jominy, D - 0.01, medium).value!).through).toBe(true);
    expect(barVerdict(barHardness(jominy, D + 0.01, medium).value!).through).toBe(false);
    // independent route: J50 of the book curve, then the bar whose centre is at J50 on Fig 6.10
    const J50 = inchesToSixteenths(curveHalfMartensite(inches, 0.45).value!);
    const fig = medium === 'water' ? fig6_10a : fig6_10b;
    const centre = fig.curves.find((c) => c.key === 'centre')!;
    const Dfig = lookupY(monotoneEnvelope(centre.points, 'increasing').points, J50).value!;
    expect(Math.abs(D - Dfig)).toBeLessThan(0.01);
  });

  it('a deep-hardening steel keeps its centre hard over the whole range: a lower bound only', () => {
    const r = throughHardenedLimit(book('4145').jominy, 'water');
    expect(r.value).toBeNull();
    expect(r.bound!.lower!).toBeGreaterThan(3.9);
  });
});
