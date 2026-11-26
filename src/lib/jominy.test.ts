import { describe, expect, it } from 'vitest';
import { analyse, coolingRateAt, diFromJominy, hardness50M, jominyChain, jominyFromDI, type JominyReading } from './jominy';
import { MM_PER_SIXTEENTH } from './units';

const R = (pairs: [number, number][]): JominyReading[] => pairs.map(([position, hrc]) => ({ position, hrc }));
const example = R([[1, 59], [2, 54], [3, 50], [4, 46], [6, 40], [8, 35]]);

describe('hardness of 50% martensite', () => {
  it('hand-calculated values', () => {
    expect(hardness50M(0.4).value).toBe(43);
    expect(hardness50M(0.45).value).toBe(45);
    expect(hardness50M(0.7).value).toBe(52.5);
    expect(hardness50M(0.8).value).toBe(54);
    expect(hardness50M(0.1).value).toBeNull();
    expect(hardness50M(0.85).value).toBeNull();
  });
  it('shows its sources', () => {
    expect(hardness50M(0.4).provenance.map((p) => p.badge)).toEqual(['lecture']);
    expect(hardness50M(0.8).provenance.map((p) => p.badge)).toEqual(['book-text']);
    expect(hardness50M(0.7).provenance.map((p) => p.badge)).toEqual(['computed', 'lecture', 'book-text']);
  });
});

describe('analyse Jominy readings', () => {
  it('J50 = 5.0 exactly for the hand example (46 -> 40 crosses 43 halfway between 4 and 6)', () => {
    const r = analyse(example, 0.4);
    expect(r.value).toBe(5.0);
    expect(r.relation).toBe('=');
    expect(r.between).toEqual([{ J: 4, hrc: 46 }, { J: 6, hrc: 40 }]);
  });

  it('sorts and converts mm readings to sixteenths', () => {
    const mm = example.map((r) => ({ position: r.position * MM_PER_SIXTEENTH, hrc: r.hrc })).reverse();
    expect(analyse(mm, 0.4, 'mm').value).toBeCloseTo(5.0, 12);
  });

  it('deep and shallow hardening give bounds, not values', () => {
    const deep = analyse(R([[1, 60], [2, 59], [3, 58], [4, 57], [6, 56], [8, 55]]), 0.4);
    expect(deep).toMatchObject({ value: null, relation: '>', bound: { lower: 8 } });
    expect(deep.warnings.map((w) => w.code)).toContain('DEEP_HARDENING');
    const shallow = analyse(R([[1, 40], [2, 35], [3, 30], [4, 28], [6, 26], [8, 25]]), 0.4);
    expect(shallow).toMatchObject({ value: null, relation: '<', bound: { upper: 1 } });
  });

  it('warns but never removes readings', () => {
    const r = analyse(R([[1, 59], [2, 54], [3, 57], [4, 75], [6, 40]]), 0.4);
    const codes = r.warnings.map((w) => w.code);
    expect(codes).toContain('READING_RISE');
    expect(codes).toContain('HRC_OUT_OF_RANGE');
    expect(codes).toContain('FEW_READINGS');
    // wider spacing farther from the quenched end is normal practice: never a warning
    expect(codes.some((c) => (c as string) === 'UNEVEN_SPACING')).toBe(false);
    expect(r.readings).toHaveLength(5);
  });
});

describe('Figure 6.8 and the cooling-rate scale', () => {
  it('DI from J and back', () => {
    const di = diFromJominy(8);
    expect(di.value!).toBeGreaterThan(2.8);
    expect(di.value!).toBeLessThan(3.1);
    expect(di.provenance[0]!.uncertainty).toBeDefined();
    expect(jominyFromDI(di.value!).value).toBeCloseTo(8, 9);
    expect(diFromJominy(0.5).value).toBeNull();
    expect(diFromJominy(40).bound!.lower).toBeCloseTo(6.378, 3);
  });

  it('cooling rate at 700 C from the book scale, lecture shown only for comparison', () => {
    const c = coolingRateAt(2);
    expect(c.value).toBeCloseTo(170, 0);
    expect(c.lectureComparison.value).toBeCloseTo(110, 6);
    expect(c.lectureComparison.provenance[0]!.badge).toBe('lecture');
    expect(coolingRateAt(30).lowConfidence).toBe(true);
    expect(coolingRateAt(0.5).value).toBeNull();
  });
});

describe('chain readings -> J50 -> DI -> Dc', () => {
  it('runs the whole chain for a chosen H and for every oil and water quench of Table 6.1', () => {
    const c = jominyChain(example, 0.4, 0.5);
    expect(c.j50.value).toBe(5);
    expect(c.di.value).toBeCloseTo(diFromJominy(5).value!, 12);
    expect(c.dcChosen!.value!).toBeLessThan(c.di.value!);
    expect(c.dcByMedium.map((m) => m.H)).toEqual([0.2, 0.35, 0.5, 0.7, 1, 1.5, 2, 5]);
    const dcs = c.dcByMedium.map((m) => m.dc.value!);
    for (let i = 1; i < dcs.length; i++) expect(dcs[i]!).toBeGreaterThan(dcs[i - 1]!);
  });

  it('a deep-hardening J50 carries a lower bound through the chain', () => {
    const c = jominyChain(R([[1, 60], [2, 59], [3, 58], [4, 57], [6, 56], [8, 55]]), 0.4, Infinity);
    expect(c.di.value).toBeNull();
    expect(c.di.bound!.lower).toBeCloseTo(diFromJominy(8).value!, 12);
    expect(c.dcChosen!.bound!.lower).toBeCloseTo(diFromJominy(8).value!, 12);
  });
});

describe('few-readings warning', () => {
  it('only for 1 to 5 readings, never for none', async () => {
    const { analyse: run } = await import('./jominy');
    const pts = [1, 2, 3, 4, 6, 8].map((J, i) => ({ position: J, hrc: 60 - 4 * i }));
    expect(run([], 0.4).warnings.map((w) => w.code)).not.toContain('FEW_READINGS');
    for (let n = 1; n <= 5; n++) expect(run(pts.slice(0, n), 0.4).warnings.map((w) => w.code), String(n)).toContain('FEW_READINGS');
    expect(run(pts, 0.4).warnings.map((w) => w.code)).not.toContain('FEW_READINGS');
  });
});

describe('J50 precision (readings more than 1/16 in apart around the crossing)', () => {
  // the lecture's illustrative example: 0.40% C (43 HRC) crosses between J = 4 (46) and J = 6 (40)
  const example = [[1, 59], [2, 54], [3, 50], [4, 46], [6, 40], [8, 35]].map(([position, hrc]) => ({ position: position!, hrc: hrc! }));

  it('J50 = 5 +/- 1 between the readings at 4 and 6', async () => {
    const { analyse: run } = await import('./jominy');
    const r = run(example, 0.4);
    expect(r.value).toBeCloseTo(5, 12);
    expect(r.precision).toEqual({ plusMinus: 1, between: [4, 6] });
    expect(r.provenance.some((p) => p.formula?.startsWith('J50 ± u'))).toBe(true);
  });

  it('no precision when the two readings are 1/16 in apart or closer', async () => {
    const { analyse: run } = await import('./jominy');
    const even = [[1, 59], [2, 54], [3, 50], [4, 46], [5, 42], [6, 40]].map(([position, hrc]) => ({ position: position!, hrc: hrc! }));
    const r = run(even, 0.4);
    expect(r.value).toBeCloseTo(4 + 3 / 4, 12);
    expect(r.precision).toBeUndefined();
  });

  it('carried to DI (Fig 6.8 at J50 - u and J50 + u) and to Dc (Fig 6.6) as ranges', async () => {
    const { jominyChain: chain, diFromJominy: di } = await import('./jominy');
    const { dcFromDIChart } = await import('./grossmann');
    const c = chain(example, 0.4, 1.0);
    expect(c.di.range).toEqual([di(4).value, di(6).value]);
    expect(c.di.range![0]).toBeLessThan(c.di.value!);
    expect(c.di.range![1]).toBeGreaterThan(c.di.value!);
    expect(c.dcChosen!.range).toEqual([dcFromDIChart(c.di.range![0], 1.0), dcFromDIChart(c.di.range![1], 1.0)]);
    expect(c.dcChosen!.range![0]).toBeLessThan(c.dcChosen!.value!);
    expect(c.dcChosen!.range![1]).toBeGreaterThan(c.dcChosen!.value!);
    for (const m of c.dcByMedium) if (m.dc.value != null) expect(m.dc.range, String(m.H)).toBeDefined();
    // evenly spaced readings: no range anywhere
    const even = [[1, 59], [2, 54], [3, 50], [4, 46], [5, 42], [6, 40]].map(([position, hrc]) => ({ position: position!, hrc: hrc! }));
    const e = chain(even, 0.4, 1.0);
    expect(e.di.range).toBeUndefined();
    expect(e.dcChosen!.range).toBeUndefined();
  });

  it('step 2 note: the book gives no value, taken from the lecture table', async () => {
    const { hardness50M: h } = await import('./jominy');
    const note = h(0.4).warnings[0]!.messageAr.replace(/[⁦-⁩]/g, '');
    expect(note).toBe('الكتاب لا يعطي هذه القيمة، فأُخذت من جدول المحاضرة 04 (قيم مختارة من ASTM A255)');
  });
});

