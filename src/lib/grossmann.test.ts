import { describe, expect, it } from 'vitest';
import { fig6_6 } from '../data/book/fig6_6';
import { formulaAr } from '../i18n/formula';
import { besselJ, centreTheta, dcFromDI, diFromDc, diFromDcModel, dcFromDIModel, eigenvalues, foHalf } from './grossmann';

describe('heat-conduction cross-check model', () => {
  it('Bessel functions and their zeros', () => {
    expect(besselJ(0, 0)).toBeCloseTo(1, 14);
    expect(besselJ(1, 1)).toBeCloseTo(0.4400505857, 9);
    expect(besselJ(0, 50)).toBeCloseTo(0.0558123277, 9);
    expect(eigenvalues(Infinity, 3)).toEqual([expect.closeTo(2.404825558, 8), expect.closeTo(5.520078110, 8), expect.closeTo(8.653727913, 8)]);
    // lambda J1 = Bi J0 at Bi = 1: first root 1.2558
    expect(eigenvalues(1, 1)[0]).toBeCloseTo(1.25578, 4);
    expect(eigenvalues(5, 40)).toHaveLength(40);
  });

  it('centre temperature starts at 1 and falls', () => {
    expect(centreTheta(Infinity, 0.01)).toBeCloseTo(1, 6);
    expect(centreTheta(Infinity, 0.3)).toBeLessThan(centreTheta(Infinity, 0.2));
  });

  it('Fo_half(infinity) = 0.2005', () => {
    expect(Math.abs(foHalf(Infinity) - 0.2005)).toBeLessThanOrEqual(0.0005);
    expect(foHalf(5)).toBeGreaterThan(foHalf(Infinity));
  });

  it('Dc = 1 in, H = 5: model DI = 1.176 in; chart (Fig 6.6) 1.2 +/- 0.1', () => {
    expect(Math.abs(diFromDcModel(1, 5)! - 1.176)).toBeLessThanOrEqual(0.005);
    const r = diFromDc(1, 5);
    expect(Math.abs(r.value! - 1.2)).toBeLessThanOrEqual(0.1);
    expect(r.crossCheck.model).toBeCloseTo(diFromDcModel(1, 5)!, 12);
    expect(r.crossCheck.difference).toBeCloseTo(r.crossCheck.model! - r.value!, 12);
    expect(r.crossCheck.provenance.badge).toBe('computed');
  });

  it('H = infinity: the model gives DI = Dc exactly', () => {
    expect(diFromDcModel(2.3, Infinity)).toBe(2.3);
    expect(dcFromDIModel(2.3, Infinity)).toBe(2.3);
  });

  it('model inverse', () => {
    const di = diFromDcModel(1.7, 0.5)!;
    expect(dcFromDIModel(di, 0.5)).toBeCloseTo(1.7, 9);
  });
});

describe('Figure 6.6 lookups', () => {
  it('H = infinity uses DI = Dc by definition, never the drawn line', () => {
    for (const d of [0.3, 1.0, 1.4, 3.0, 5.5]) {
      expect(dcFromDI(d, Infinity).value).toBe(d);
      expect(diFromDc(d, Infinity).value).toBe(d);
    }
    const r = dcFromDI(1.0, Infinity);
    expect(r.provenance[0]!.badge).toBe('book-table');
    expect(r.provenance[0]!.source!.printedPage).toBe(113);
    expect(r.warnings.map((w) => w.auditId)).toContain('fig66-hinf-line');
  });

  it('on a drawn curve no H interpolation is used', () => {
    const r = dcFromDI(2.0, 1.0);
    expect(r.curvesUsed).toEqual([1]);
    expect(r.provenance.map((p) => p.badge)).toEqual(['book-figure']);
    expect(r.value!).toBeGreaterThan(1.15);
    expect(r.value!).toBeLessThan(1.35);
  });

  it('between drawn curves: log10 H interpolation, monotone in H', () => {
    const r = dcFromDI(2.0, 0.35);
    expect(r.curvesUsed).toEqual([0.2, 0.5]);
    expect(r.provenance[0]!.badge).toBe('computed');
    const dcs = [0.1, 0.2, 0.35, 0.5, 0.7, 1, 1.5, 2, 5].map((h) => dcFromDI(2.0, h).value!);
    for (let i = 1; i < dcs.length; i++) expect(dcs[i]!).toBeGreaterThan(dcs[i - 1]!);
  });

  it('round trip on a drawn curve', () => {
    expect(diFromDc(dcFromDI(3.0, 2).value!, 2).value).toBeCloseTo(3.0, 9);
  });

  it('H outside 0.1-5 (and not infinity) is refused; beyond the drawing gives null with a bound', () => {
    expect(dcFromDI(2, 0.05).value).toBeNull();
    expect(dcFromDI(2, 0.05).warnings[0]!.code).toBe('OUT_OF_BOOK_RANGE');
    expect(dcFromDI(2, 8).value).toBeNull();
    const big = dcFromDI(6.3, 1.0);
    expect(big.value).toBeNull();
    expect(big.bound!.lower!).toBeGreaterThan(3.9);
  });
});

describe('the popover of a Fig 6.6 value names the curves it was read from', () => {
  const strip = (s: string | undefined | null) => (s ?? '').replace(/[\u2066-\u2069]/g, '');
  const drawn = fig6_6.curves.map((c) => c.param as number).filter(Number.isFinite);

  it.each([
    [0.35, 0.2, 0.5],
    [0.7, 0.5, 1],
    [1.5, 1, 2],
  ])('H = %s (not drawn): interpolated between H = %s and H = %s', (H, a, b) => {
    expect(drawn).not.toContain(H);
    const r = dcFromDI(2.19, H);
    expect(r.curvesUsed).toEqual([a, b]);
    const computed = r.provenance.find((p) => p.badge === 'computed')!;
    expect(strip(formulaAr(computed.formula!))).toContain(`بين منحنى H = ${a} ومنحنى H = ${b} في الشكل 6.6`);
    const figure = r.provenance.find((p) => p.badge === 'book-figure')!;
    expect(figure.source!.id).toBe('Figure 6.6');
    expect(strip(figure.noteAr)).toBe(`المنحنى H = ${H} غير مرسوم في الشكل 6.6، فالقيمة مستكملة بين المنحنى H = ${a} والمنحنى H = ${b}`);
    expect(strip(diFromDc(1, H).provenance.find((p) => p.badge === 'book-figure')!.noteAr)).toContain(`بين المنحنى H = ${a} والمنحنى H = ${b}`);
  });

  it.each(drawn.map((H) => [H]))('H = %s (drawn): read on that curve, no interpolation', (H) => {
    const r = dcFromDI(1.5, H);
    expect(r.curvesUsed).toEqual([H]);
    expect(r.provenance.map((p) => p.badge)).toEqual(['book-figure']);
    expect(strip(r.provenance[0]!.noteAr)).toBe(`مقروءة على المنحنى المرسوم H = ${H} في الشكل 6.6`);
  });
});

describe('calculator round trip DI -> Dc -> DI (Figure 6.6)', () => {
  const Hs = [0.2, 0.35, 0.5, 0.7, 1, 1.5, 2, 5, Infinity];
  const DIs = [0.8, 1.5, 2.2, 3, 4.2];
  it.each(Hs.flatMap((H) => DIs.map((DI) => [H, DI])))('H = %s, DI = %s in: within 1%', (H, DI) => {
    const dc = dcFromDI(DI, H);
    if (dc.value == null) return; // outside the drawn curves: nothing to return to
    const back = diFromDc(dc.value, H).value!;
    expect(Math.abs(back - DI) / DI).toBeLessThanOrEqual(0.01);
  });

  it('between drawn curves the inverse names the bisection and both curves', () => {
    const r = diFromDc(1, 0.35);
    expect(r.curvesUsed).toEqual([0.2, 0.5]);
    expect(r.provenance.filter((p) => p.badge === 'computed').map((p) => p.formula)).toHaveLength(2);
    expect(dcFromDI(r.value!, 0.35).value!).toBeCloseTo(1, 9);
  });

  it('the curve for H = 0.35 lies between the drawn H = 0.2 and H = 0.5 curves', async () => {
    const { grossmannCurve } = await import('./grossmann');
    const c = grossmannCurve(0.35);
    expect(c.interpolated).toBe(true);
    expect(c.points.length).toBeGreaterThan(20);
    const { lookupY } = await import('./interp');
    const drawn = (H: number) => grossmannCurve(H).points.map((p) => [p.DI, p.Dc] as const);
    for (const p of c.points) {
      expect(p.Dc).toBeGreaterThan(lookupY(drawn(0.2), p.DI, 'increasing').value!);
      expect(p.Dc).toBeLessThan(lookupY(drawn(0.5), p.DI, 'increasing').value!);
    }
    expect(grossmannCurve(1).interpolated).toBe(false);
  });
});
