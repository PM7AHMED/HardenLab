import { describe, expect, it } from 'vitest';
import { baseDI, factor, figureEnd, idealDiameter, tableEnd } from './composition';

describe('base DI (Table 6.3 / Figure 6.11)', () => {
  it('reads a printed cell exactly with the book-table badge', () => {
    const b = baseDI(0.5, 8);
    expect(b.value).toBe(0.22);
    expect(b.provenance.map((p) => p.badge)).toEqual(['book-table']);
    expect(b.method).toBe('table');
  });
  it('is linear in C between rows and labels the interpolation computed', () => {
    const b = baseDI(0.43, 8);
    expect(b.value).toBeCloseTo(0.1976 + 0.6 * (0.209 - 0.1976), 12);
    expect(b.provenance.map((p) => p.badge)).toEqual(['computed', 'book-table']);
  });
  it('is linear in the grain-size number between columns', () => {
    expect(baseDI(0.4, 7.5).value).toBeCloseTo((0.213 + 0.1976) / 2, 12);
  });
  it('flags audited cells', () => {
    expect(baseDI(0.5, 6).warnings.map((w) => w.auditId)).toContain('t63-gs6-c050');
    expect(baseDI(0.52, 6).warnings.map((w) => w.auditId)).toContain('t63-gs6-c050');
    expect(baseDI(0.5, 8).warnings.filter((w) => w.code === 'AUDITED_VALUE')).toEqual([]);
  });
  it('uses Figure 6.11 for grain sizes 4-5', () => {
    const b = baseDI(0.5, 5);
    expect(b.method).toBe('figure');
    expect(b.provenance[0]!.badge).toBe('book-figure');
    expect(b.provenance[0]!.uncertainty).toBeDefined();
    expect(baseDI(0.2, 4).value).toBeNull(); // the GS 4 curve starts near 0.32% C
    expect(baseDI(0.2, 4).warnings[0]!.code).toBe('OUT_OF_BOOK_RANGE');
    const between = baseDI(0.5, 5.5);
    expect(between.provenance.map((p) => p.badge)).toEqual(['computed', 'book-figure']);
  });
  it('returns null above 0.90% C with the book note on hardenability above 0.8% C', () => {
    const b = baseDI(0.95, 8);
    expect(b.value).toBeNull();
    expect(b.warnings.map((w) => w.code)).toEqual(['HIGH_CARBON', 'HIGH_CARBON']);
    expect(b.warnings[1]!.source!.printedPage).toBe(119);
    expect(baseDI(0.5, 9).value).toBeNull();
    expect(baseDI(0.03, 8).value).toBeNull();
  });
});

describe('multiplying factors (Table 6.3 / Figure 6.12)', () => {
  it('table cells', () => {
    expect(factor('Mn', 0.6).value).toBe(3.0);
    expect(factor('Cr', 1.0).value).toBe(3.16);
    expect(factor('Cr', 1.0).provenance.map((p) => p.badge)).toEqual(['book-table']);
    expect(factor('Mn', 0.55).auditIds).toEqual(['t63-mn-055']);
  });

  it('Ni 2.00% is beyond the table: Figure 6.12 anchored to Table 6.3 at 1.00%', () => {
    const ni = factor('Ni', 2.0);
    expect(ni.method).toBe('anchored-figure');
    expect(ni.value!).toBeGreaterThan(1.75);
    expect(ni.value!).toBeLessThan(1.95);
    expect(ni.value!).toBeCloseTo((1.364 * ni.figureRaw!) / ni.anchor!.figureAtEnd, 12);
    expect(ni.figureRaw!).toBeCloseTo(1.84, 2); // phase 1 raw reading of the curve
    expect(ni.provenance.map((p) => p.badge)).toEqual(['computed', 'book-figure', 'book-table']);
    expect(ni.value!).toBeCloseTo(1.7792, 4); // reported value
  });

  it('Cr and Ni are continuous and non-decreasing across 1.00%', () => {
    for (const el of ['Cr', 'Ni'] as const) {
      const at = factor(el, 1.0).value!;
      expect(factor(el, 1.0 + 1e-9).value!).toBeCloseTo(at, 6);
      let prev = 0;
      for (let i = 5; i <= Math.floor(figureEnd(el) * 100); i++) {
        const v = factor(el, i / 100).value!;
        expect(v, `${el} ${i / 100}`).toBeGreaterThanOrEqual(prev - 1e-12);
        prev = v;
      }
    }
  });

  it('beyond the plotted maximum: null', () => {
    expect(tableEnd('Mn')).toBe(1.0);
    expect(factor('Mn', 1.05).value).toBeNull(); // the Mn line ends at about 0.84%
    expect(tableEnd('Mo')).toBe(0.9);
    expect(factor('Mo', 0.95).value).toBeNull();
    expect(factor('Cr', 1.4).value).toBeNull();
    expect(factor('Cr', 1.4).warnings[0]!.code).toBe('OUT_OF_BOOK_RANGE');
    expect(factor('Cr', 1.2).warnings.map((w) => w.auditId)).toContain('fig612-cr-vs-table');
  });

  it('S and P are unity (p.118); B, Co and V have no factor in the book', () => {
    expect(factor('S', 0.04).value).toBe(1);
    expect(factor('P', 0.04).provenance[0]!.source!.printedPage).toBe(118);
    for (const el of ['B', 'Co', 'V'] as const) {
      const f = factor(el, 0.002);
      expect(f.value).toBeNull();
      expect(f.warnings[0]!.code).toBe('NO_BOOK_FACTOR');
      expect(f.warnings[1]!.source!.printedPage).toBeGreaterThanOrEqual(118);
      expect(f.warnings[1]!.source!.printedPage).toBeLessThanOrEqual(121);
    }
  });

  it('zero content gives 1; below 0.05% is linear from 1 to the first cell', () => {
    expect(factor('Ni', 0).value).toBe(1);
    expect(factor('Mn', 0.025).value).toBeCloseTo(1 + 0.167 / 2, 12);
  });
});

describe('ideal critical diameter', () => {
  it('book example p.118 with the app sources', () => {
    const r = idealDiameter({ C: 0.5, Mn: 0.6, Cr: 1.0, Ni: 2.0 }, 8);
    const step = (k: string) => r.steps.find((s) => s.key === k)!.result.value!;
    expect(step('base')).toBe(0.22);
    expect(step('Mn')).toBe(3.0);
    expect(step('Cr')).toBe(3.16);
    const fNi = step('Ni');
    expect(fNi).toBeGreaterThan(1.75);
    expect(fNi).toBeLessThan(1.95);
    expect(Math.abs(r.value! - 0.22 * 3.0 * 3.16 * fNi)).toBeLessThan(1e-9);
    expect(r.value!).toBeGreaterThan(3.6);
    expect(r.value!).toBeLessThan(4.0);
  });

  it('AISI 8640 maximum and minimum (Table 6.3, linear interpolation, grain size 8)', () => {
    const max = idealDiameter({ C: 0.43, Mn: 1.0, Si: 0.35, Ni: 0.7, Cr: 0.6, Mo: 0.25 }, 8);
    const min = idealDiameter({ C: 0.38, Mn: 0.75, Si: 0.2, Ni: 0.4, Cr: 0.4, Mo: 0.15 }, 8);
    expect(Math.abs(max.value! - 5.56)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(min.value! - 2.38)).toBeLessThanOrEqual(0.02);
    // the book's own listed numbers give 5.38 and 2.44 (audit ex8640-*)
    expect(0.1976 * 4.333 * 1.245 * 1.255 * 2.296 * 1.75).toBeCloseTo(5.38, 2);
    expect(0.1974 * 3.5 * 1.14 * 1.146 * 1.864 * 1.45).toBeCloseTo(2.44, 2);
  });

  it('every step carries its source; audited cells are flagged', () => {
    const r = idealDiameter({ C: 0.5, Mn: 0.55 }, 6);
    expect(r.steps.map((s) => s.auditIds)).toEqual([['t63-gs6-c050'], ['t63-mn-055']]);
    expect(r.provenance[0]!.formula).toBe('DI = base x F_Mn');
  });

  it('an element without a book factor makes DI null but keeps the partial product', () => {
    const r = idealDiameter({ C: 0.4, Mn: 0.8, B: 0.002 }, 8);
    expect(r.value).toBeNull();
    expect(r.partial!.excluded).toEqual(['B']);
    expect(r.partial!.value).toBeCloseTo(0.1976 * 3.667, 12);
  });
});
