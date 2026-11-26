import { describe, expect, it } from 'vitest';
import { COMPOSITION_EXAMPLES } from '../state/compositionExamples';
import { idealDiameter, type Composition, type UnfactoredElement } from './composition';
import { dcFromDI } from './grossmann';
import { jominyFromDI } from './jominy';
import { compositionReceipt } from './receipt';

const cases: [string, Composition, number, UnfactoredElement[]][] = [
  ['plain carbon', { C: 0.45 }, 7, []],
  ['p.118 example', { C: 0.5, Mn: 0.6, Cr: 1.0, Ni: 2.0 }, 8, []],
  ['AISI 8640 max', { C: 0.43, Mn: 1.0, Si: 0.35, Ni: 0.7, Cr: 0.6, Mo: 0.25 }, 8, []],
  ['audited cells, grain 6', { C: 0.5, Mn: 0.55, Ni: 0.9 }, 6, []],
  ['between columns', { C: 0.37, Mn: 0.83, Mo: 0.2, S: 0.03, P: 0.02 }, 6.5, []],
  ['figure base', { C: 0.6, Cr: 0.5 }, 4.5, []],
  ['out of range', { C: 0.5, Mn: 1.4 }, 8, []],
  ['boron', { C: 0.4, Mn: 0.8 }, 8, ['B']],
];

describe('composition receipt', () => {
  it.each(cases)('%s: the total is exactly idealDiameter()', (_n, c, gs, present) => {
    const r = compositionReceipt({ composition: c, grainSize: gs, present, H: 0.35 });
    const di = idealDiameter(c, gs, present);
    expect(r.total.value).toBe(di.value);
    expect(r.total.partial?.value).toBe(di.partial?.value);
    expect(r.lines.map((l) => l.value)).toEqual(di.steps.map((s) => s.result.value));
    // the last running product is the total whenever the total exists
    if (di.value != null) expect(r.lines[r.lines.length - 1]!.running).toBeCloseTo(di.value, 12);
  });

  it('the book examples give 3.71, 5.56 and 2.38 in with the app sources', () => {
    const got = COMPOSITION_EXAMPLES.map((e) => {
      const c: Composition = { C: e.inputs.C };
      for (const [k, v] of Object.entries(e.inputs.amounts)) if (v != null) (c as unknown as Record<string, number>)[k] = v;
      return Number(compositionReceipt({ composition: c, grainSize: e.inputs.grainSize, H: null }).total.value!.toFixed(2));
    });
    expect(got).toEqual([3.71, 5.56, 2.38]);
    expect(COMPOSITION_EXAMPLES.map((e) => e.printedDI)).toEqual([3.7, 5.4, 2.44]);
  });

  it('flags the audited Table 6.3 cells on their lines and names out-of-range inputs', () => {
    const r = compositionReceipt({ composition: { C: 0.5, Mn: 0.55, Cr: 1.4 }, grainSize: 6, H: null });
    const line = (k: string) => r.lines.find((l) => l.key === k)!;
    expect(line('base').auditIds).toEqual(['t63-gs6-c050']);
    expect(line('Mn').auditIds).toEqual(['t63-mn-055']);
    expect(line('Cr').outOfRange).toBe(true);
    expect(line('Cr').warnings[0]!.code).toBe('OUT_OF_BOOK_RANGE');
    expect(r.total.value).toBeNull();
  });

  it('B: lower bound; Co: upper bound; V or B with Co: no direction', () => {
    // partial DI about 1.68 in: inside Figure 6.6 at H = 1 and inside Figure 6.8
    const c: Composition = { C: 0.5, Mn: 0.8, Cr: 0.5 };
    const partial = 0.22 * 3.667 * 2.08;
    const b = compositionReceipt({ composition: c, grainSize: 8, present: ['B'], H: 1 });
    expect(b.total.value).toBeNull();
    expect(b.total.partial!.value).toBeCloseTo(partial, 12);
    expect(b.total.partial!.direction).toBe('lower');
    expect(b.total.partial!.provenance[0]!.source!.printedPage).toBe(121);
    expect(b.dc.bound!.lower).toBeCloseTo(dcFromDI(partial, 1).value!, 12);
    expect(b.j50.bound!.lower).toBeCloseTo(jominyFromDI(partial).value!, 12);
    expect(b.lines.find((l) => l.key === 'B')!).toMatchObject({ noFactor: true, wt: null, value: null });

    const co = compositionReceipt({ composition: c, grainSize: 8, present: ['Co'], H: 1 });
    expect(co.total.partial!.direction).toBe('upper');
    expect(co.total.partial!.provenance[0]!.source!.printedPage).toBe(119);
    expect(co.dc.bound!.upper).toBeCloseTo(dcFromDI(partial, 1).value!, 12);

    const v = compositionReceipt({ composition: c, grainSize: 8, present: ['V'], H: 1 });
    expect(v.total.partial!.direction).toBeNull();
    expect(v.total.partial!.provenance.map((p) => p.source!.printedPage)).toEqual([120, 120]);
    expect(v.dc.value).toBeNull();
    expect(v.dc.bound).toBeUndefined();
    expect(v.dc.warnings[0]!.code).toBe('NOT_DETERMINED');

    expect(compositionReceipt({ composition: c, grainSize: 8, present: ['B', 'Co'], H: 1 }).total.partial!.direction).toBeNull();
    expect(compositionReceipt({ composition: c, grainSize: 8, present: ['B', 'V'], H: 1 }).total.partial!.direction).toBeNull();
  });

  it('Dc follows Figure 6.6 for the chosen H and J50 follows Figure 6.8 backwards', () => {
    const r = compositionReceipt({ composition: { C: 0.4, Mn: 0.8 }, grainSize: 8, H: 0.35 });
    expect(r.dc.value).toBe(dcFromDI(r.total.value!, 0.35).value);
    expect(r.j50.value).toBe(jominyFromDI(r.total.value!).value);
    expect(compositionReceipt({ composition: { C: 0.4 }, grainSize: 8, H: null }).dc.value).toBeNull();
  });
});
