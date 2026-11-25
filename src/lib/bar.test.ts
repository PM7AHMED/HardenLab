import { describe, expect, it } from 'vitest';
import { BAR_POSITIONS, barDiameterRange, barHardness, equivalentJominy, type BarPoint, type JominyCurve, type Medium } from './bar';

// illustrative falling Jominy curve (a test input, not data): J = 1 ... 32
const falling: JominyCurve = {
  carbon: 0.4,
  points: Array.from({ length: 32 }, (_, i) => [i + 1, 20 + 40 * Math.exp(-(i + 1) / 8)] as const),
};
const pick = (pts: BarPoint[], p: BarPoint['position']) => pts.find((x) => x.position === p)!;
const diameters = Array.from({ length: 36 }, (_, i) => 0.5 + i * 0.1); // 0.5 ... 4.0

describe('round bar hardness from Figure 6.10', () => {
  it('a falling Jominy curve gives centre <= 1/2R <= 3/4R <= surface', () => {
    for (const medium of ['water', 'oil'] as Medium[])
      for (const D of [2.0, 2.5, 3.0, 3.5]) {
        const v = barHardness(falling, D, medium).value!;
        const h = BAR_POSITIONS.map((p) => pick(v.points, p).hardness!);
        expect(h.every((x) => x != null)).toBe(true);
        const [s, r34, r12, c] = h as [number, number, number, number];
        expect(c).toBeLessThanOrEqual(r12);
        expect(r12).toBeLessThanOrEqual(r34);
        expect(r34).toBeLessThanOrEqual(s);
      }
  });

  it('a larger diameter never gives a harder centre', () => {
    for (const medium of ['water', 'oil'] as Medium[]) {
      let prev = Infinity;
      for (const D of diameters) {
        const r = barHardness(falling, D, medium);
        const c = r.value ? pick(r.value.points, 'centre').hardness : null;
        if (c == null) continue;
        expect(c, `${medium} ${D}`).toBeLessThanOrEqual(prev + 1e-12);
        prev = c;
      }
    }
  });

  it('oil never gives a harder point than water at the same diameter and position', () => {
    for (const D of diameters) {
      const w = barHardness(falling, D, 'water').value;
      const o = barHardness(falling, D, 'oil').value;
      if (!w || !o) continue;
      for (const p of BAR_POSITIONS) {
        const hw = pick(w.points, p).hardness;
        const ho = pick(o.points, p).hardness;
        if (hw == null || ho == null) continue;
        expect(ho, `${D} ${p}`).toBeLessThanOrEqual(hw + 1e-12);
      }
    }
  });

  it('diameters outside the figure return null', () => {
    const [lo, hi] = barDiameterRange('water');
    expect(lo).toBeCloseTo(0.456, 3);
    expect(hi).toBeCloseTo(3.998, 3);
    expect(barHardness(falling, 0.3, 'water').value).toBeNull();
    expect(barHardness(falling, 4.5, 'oil').value).toBeNull();
    expect(barHardness(falling, 4.5, 'oil').warnings[0]!.code).toBe('OUT_OF_BOOK_RANGE');
  });

  it('positions the figure does not draw are null with a bound, never extrapolated', () => {
    const v = barHardness(falling, 1.0, 'water').value!;
    const s = pick(v.points, 'surface');
    expect(s.J).toBeNull();
    expect(s.JBound!.upper).toBeCloseTo(1.01, 2);
    expect(s.hardness).toBeNull();
  });

  it('the water centre dip uses the monotone envelope (one answer) and cites the audit', () => {
    const e = equivalentJominy('water', 'centre', 0.47);
    expect(e.value!).toBeGreaterThan(1.2);
    expect(e.touchesDip).toBe(true);
    const v = barHardness(falling, 0.47, 'water');
    expect(v.warnings.map((w) => w.auditId)).toContain('fig610a-centre-dip');
  });

  it('low confidence above J = 20 with the larger uncertainty', () => {
    const v = barHardness(falling, 3.9, 'oil').value!;
    const c = pick(v.points, 'centre');
    expect(c.J!).toBeGreaterThan(20);
    expect(c.lowConfidence).toBe(true);
    expect(c.JUncertainty).toBe(2.5);
    expect(c.hardnessRange![0]).toBeLessThan(c.hardness!);
    expect(pick(v.points, 'surface').lowConfidence).toBe(false);
  });

  it('profile: symmetric, chart points exact, shape between them labelled interpolated', () => {
    const v = barHardness(falling, 2.5, 'water').value!;
    const at = (x: number) => v.profile.find((s) => Math.abs(s.xIn - x) < 1e-12)!;
    expect(at(1.25).hrc).toBeCloseTo(pick(v.points, 'surface').hardness!, 12);
    expect(at(-1.25).hrc).toBeCloseTo(at(1.25).hrc!, 12);
    expect(at(0).kind).toBe('chart');
    expect(v.profile.filter((s) => s.kind === 'interpolated').length).toBeGreaterThan(30);
    // the monotone cubic never leaves the range of the chart points
    const hs = v.points.map((p) => p.hardness!);
    for (const s of v.profile) {
      expect(s.hrc!).toBeLessThanOrEqual(Math.max(...hs) + 1e-9);
      expect(s.hrc!).toBeGreaterThanOrEqual(Math.min(...hs) - 1e-9);
    }
  });

  it('50% martensite ring and per-position check', () => {
    const v = barHardness(falling, 2.5, 'water').value!;
    expect(v.hardness50M.value).toBe(43);
    expect(pick(v.points, 'surface').atOrAbove50M).toBe(true);
    expect(pick(v.points, 'centre').atOrAbove50M).toBe(false);
    expect(v.ring.status).toBe('ring');
    expect(v.ring.rFraction!).toBeGreaterThan(0.75);
    expect(v.ring.rFraction!).toBeLessThan(1);
    expect(v.ring.depthIn!).toBeCloseTo(1.25 * (1 - v.ring.rFraction!), 12);
    expect(barHardness(falling, 2.5, 'oil').value!.ring.status).toBe('not-hardened');
    expect(barHardness(falling, 0.6, 'water').value!.ring.status).toBe('through-hardened');
  });

  it('states the quench conditions of the chart', () => {
    const r = barHardness(falling, 2, 'oil');
    expect(r.warnings.find((w) => w.code === 'CHART_CONDITIONS')!.source!.printedPage).toBe(116);
  });
});
