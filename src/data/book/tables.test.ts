// Spot checks of the book tables against the rendered pages (values re-read from the page images).
import { describe, expect, it } from 'vitest';
import { table6_1 } from './table6_1';
import { table6_2 } from './table6_2';
import { table6_3, TABLE6_3_PERCENT } from './table6_3';

describe('Table 6.1 (p.113)', () => {
  const row = (printedH: string) => table6_1.rows.find((r) => r.printedH === printedH)!;

  it('has the 11 printed rows in order, ending with the ideal quench', () => {
    expect(table6_1.rows.map((r) => r.printedH)).toEqual(['0.02', '0.04', '0.20', '0.35', '0.50', '0.70', '1.00', '1.50', '2.00', '5.00', '∞']);
    expect(table6_1.source).toMatchObject({ printedPage: 113, pdfPage: 129 });
  });

  it.each([
    ['0.02', 'Air', 'Still'],
    ['0.04', 'Air', 'Agitated'],
    ['0.20', 'Poor oil quench', 'No agitation'],
    ['0.35', 'Good oil quench', 'Moderate agitation'],
    ['0.50', 'Very good oil quench', 'Good agitation'],
    ['0.70', 'Strong oil quench', 'Violent agitation'],
    ['1.00', 'Poor water quench', 'No agitation'],
    ['1.50', 'Very good water quench', 'Strong agitation'],
    ['2.00', 'Brine quench', 'No agitation'],
    ['5.00', 'Brine quench', 'Violent agitation'],
  ])('H = %s is %s, %s', (h, medium, state) => {
    expect(row(h)).toMatchObject({ medium, state, H: Number(h) });
  });

  it('ideal quench: H = Infinity with an empty state cell', () => {
    expect(row('∞')).toMatchObject({ H: Infinity, medium: 'Ideal quench', state: null, stateAr: null });
  });
});

describe('Table 6.2 (p.115)', () => {
  const row = (aisi: string) => table6_2.rows.find((r) => r.aisi === aisi)!;

  it('lists the 9 printed families', () => {
    expect(table6_2.rows.map((r) => r.aisi)).toEqual(['10XX', '13XX', '41XX', '43XX', '51XX', '61XX', '86XX', '87XX', '92XX']);
  });

  it.each([
    ['10XX', 1.1, 1],
    ['13XX', 3.3, 1.2],
    ['41XX', 6.3, 1.3],
    ['43XX', 7.5, 1.6],
    ['51XX', 3.3, 1.2],
    ['61XX', 3.7, 1.4],
    ['86XX', 4.0, 1.4],
    ['87XX', 4.4, 1.4],
    ['92XX', 2.7, 1.3],
  ])('%s: average DI %s in, relative cost %s', (aisi, di, cost) => {
    expect(row(aisi).averageDI).toBe(di);
    expect(row(aisi).relativeCost).toBe(cost);
  });

  it('carbon basis: 43XX at 0.4% C, 92XX at 0.55% C, the others at 0.45% C', () => {
    expect(row('43XX').carbonBasis).toBe(0.4);
    expect(row('43XX').printedDI).toBe('7.5 (0.4% C)');
    expect(row('92XX').carbonBasis).toBe(0.55);
    expect(row('92XX').printedDI).toBe('2.7 (0.55% C)');
    for (const r of table6_2.rows.filter((r) => !['43XX', '92XX'].includes(r.aisi))) expect(r.carbonBasis).toBe(0.45);
  });

  it('alloy content cells as printed', () => {
    expect(row('13XX').printedAlloyContent).toBe('1.8–2.0% Mn');
    expect(row('43XX').printedAlloyContent).toBe('0.5–0.8% Cr, 1.8% Ni, 0.3% Mo');
    expect(row('51XX').printedAlloyContent).toBe('0.8–1.l%Cr'); // misprint kept, see audit t62-cr-typo
    expect(row('92XX').printedAlloyContent).toBe('1.4–2.0% Si, 0.6–0.9% Mn, 0.0–0.7% Cr');
  });
});

describe('Table 6.3 (p.122)', () => {
  const i = (pct: string) => TABLE6_3_PERCENT.indexOf(pct as (typeof TABLE6_3_PERCENT)[number]);
  const gs = (g: 6 | 7 | 8, pct: string) => table6_3.printed.baseDI[g][i(pct)];
  const f = (el: 'Mn' | 'Si' | 'Ni' | 'Cr' | 'Mo', pct: string) => table6_3.printed.factors[el][i(pct)];

  it('has 20 rows (0.05-1.00) and every column has 20 cells', () => {
    expect(TABLE6_3_PERCENT).toHaveLength(20);
    expect(table6_3.percent[0]).toBe(0.05);
    expect(table6_3.percent[19]).toBe(1);
    for (const c of [...Object.values(table6_3.printed.baseDI), ...Object.values(table6_3.printed.factors)]) expect(c).toHaveLength(20);
  });

  it('empty cells stay empty: base DI and Mo have no 0.95 and 1.00 rows', () => {
    for (const g of [6, 7, 8] as const) {
      expect(gs(g, '0.95')).toBeNull();
      expect(gs(g, '1.00')).toBeNull();
      expect(gs(g, '0.90')).not.toBeNull();
    }
    expect(f('Mo', '0.95')).toBeNull();
    expect(f('Mo', '1.00')).toBeNull();
    expect(f('Mo', '0.90')).toBe('3.70');
    for (const el of ['Mn', 'Si', 'Ni', 'Cr'] as const) expect(table6_3.factors[el].every((v) => v !== null)).toBe(true);
  });

  it.each([
    [6, '0.05', '0.0814'],
    [6, '0.30', '0.1991'],
    [6, '0.45', '0.2440'],
    [6, '0.50', '0.2380'],
    [6, '0.85', '0.326'],
    [6, '0.90', '0.346'],
    [7, '0.10', '0.1065'],
    [7, '0.35', '0.2000'],
    [7, '0.50', '0.2380'],
    [7, '0.75', '0.293'],
    [8, '0.20', '0.1400'],
    [8, '0.40', '0.1976'],
    [8, '0.45', '0.2090'],
    [8, '0.50', '0.2200'],
    [8, '0.80', '0.278'],
    [8, '0.90', '0.296'],
  ] as const)('base DI, grain size %i, %s%% C = %s', (g, pct, v) => {
    expect(gs(g, pct)).toBe(v);
  });

  it.each([
    ['Mn', '0.05', '1.167'],
    ['Mn', '0.55', '2.883'],
    ['Mn', '0.75', '3.500'],
    ['Mn', '1.00', '4.333'],
    ['Si', '0.20', '1.140'],
    ['Si', '0.35', '1.245'],
    ['Si', '1.00', '1.700'],
    ['Ni', '0.40', '1.146'],
    ['Ni', '0.70', '1.255'],
    ['Ni', '0.90', '1.321'],
    ['Ni', '1.00', '1.364'],
    ['Cr', '0.25', '1.54'],
    ['Cr', '0.40', '1.8640'],
    ['Cr', '0.60', '2.2960'],
    ['Cr', '0.75', '2.62'],
    ['Cr', '1.00', '3.1600'],
    ['Mo', '0.15', '1.45'],
    ['Mo', '0.25', '1.75'],
    ['Mo', '0.50', '2.50'],
  ] as const)('%s at %s%% = %s', (el, pct, v) => {
    expect(f(el, pct)).toBe(v);
  });

  it('numeric view equals the printed strings', () => {
    for (const g of [6, 7, 8] as const)
      table6_3.printed.baseDI[g].forEach((p, k) => expect(table6_3.baseDI[g][k]).toBe(p === null ? null : Number(p)));
    for (const el of ['Mn', 'Si', 'Ni', 'Cr', 'Mo'] as const)
      table6_3.printed.factors[el].forEach((p, k) => expect(table6_3.factors[el][k]).toBe(p === null ? null : Number(p)));
  });
});
