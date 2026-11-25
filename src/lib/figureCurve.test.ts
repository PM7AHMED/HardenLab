import { describe, expect, it } from 'vitest';
import { fig6_9a } from '../data/book/fig6_9a';
import { curveHalfMartensite, curveHardnessAt, drawnRangeIn, figureCurveInches, sampleCurve } from './figureCurve';
import { mmToInches } from './units';

const c1045 = figureCurveInches(fig6_9a, '1045');
const c4145 = figureCurveInches(fig6_9a, '4145');

describe('lookups on a Fig 6.9(a) curve (inches)', () => {
  it('reads a drawn point exactly', () => {
    const r = curveHardnessAt(c1045, mmToInches(3.68));
    expect(r.value).toBeCloseTo(57.6, 6);
    expect(r.provenance[0]!.badge).toBe('book-figure');
    expect(r.provenance[0]!.uncertainty).toEqual({ x: 0.347, y: 0.482, xUnit: 'mm', yUnit: 'HRC' });
  });
  it('never extrapolates before the first drawn point', () => {
    const r = curveHardnessAt(c1045, 0);
    expect(r.value).toBeNull();
    expect(r.warnings[0]!.code).toBe('OUT_OF_BOOK_RANGE');
    expect(r.bound).toEqual({ lower: 57.6 });
  });
  it('finds the 50% martensite position from the 0.45% C hardness (lecture table)', () => {
    const r = curveHalfMartensite(c1045, 0.45);
    expect(r.hardness.value).toBeCloseTo(45, 6);
    expect(r.value).not.toBeNull();
    const hAt = curveHardnessAt(c1045, r.value!).value!;
    expect(hAt).toBeCloseTo(45, 6);
    expect(r.provenance.map((p) => p.badge)).toContain('lecture');
  });
  it('reports a bound when the drawn curve never falls that low', () => {
    const r = curveHalfMartensite(c4145, 0.45);
    expect(r.value).toBeNull();
    expect(r.bound?.lower).toBeCloseTo(drawnRangeIn(c4145)[1], 10);
  });
  it('samples only inside the drawn range', () => {
    const s = sampleCurve(c1045, 30);
    const [a, b] = drawnRangeIn(c1045);
    expect(s).toHaveLength(30);
    expect(s[0]!.positionIn).toBeCloseTo(a, 12);
    expect(s[29]!.positionIn).toBeCloseTo(b, 12);
  });
});
