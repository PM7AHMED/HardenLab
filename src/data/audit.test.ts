import { describe, expect, it } from 'vitest';
import { interpolateTable, interpolateX, interpolateY, maxTrendViolation } from '../lib/interp';
import { audit } from './audit';
import { exampleAisi8640, exampleP118, fig6_10a, fig6_11, fig6_12, fig6_6, fig6_8, fig6_9a, fig6_9b, table6_2, table6_3, TABLE6_3_PERCENT } from './book';
import type { DigitizedFigure } from './types';

const entry = (id: string) => {
  const e = audit.find((a) => a.id === id);
  if (!e) throw new Error(`audit entry ${id} missing`);
  return e;
};
const curve = (f: DigitizedFigure, key: string) => f.curves.find((c) => c.key === key)!.points;
const row = (pct: string) => TABLE6_3_PERCENT.indexOf(pct as (typeof TABLE6_3_PERCENT)[number]);
const product = (xs: readonly number[]) => xs.reduce((a, b) => a * b, 1);

describe('audit list', () => {
  it('ids are unique and every entry has a page, a reason and a printed value', () => {
    expect(new Set(audit.map((a) => a.id)).size).toBe(audit.length);
    for (const a of audit) {
      expect(a.source.printedPage).toBeGreaterThanOrEqual(108);
      expect(a.source.printedPage).toBeLessThanOrEqual(122);
      expect(a.reasonAr.length).toBeGreaterThan(20);
      expect(String(a.printed).length).toBeGreaterThan(0);
    }
  });

  it('printed values in the audit are the values kept in the data files (nothing changed silently)', () => {
    expect(table6_3.printed.baseDI[6][row('0.50')]).toBe(entry('t63-gs6-c050').printed);
    expect(table6_3.printed.baseDI[7][row('0.50')]).toBe('0.2380'); // equal to grain size 7
    expect(table6_3.printed.baseDI[6][row('0.85')]).toBe(entry('t63-gs6-c085').printed);
    expect(table6_3.printed.baseDI[6][row('0.80')]).toBe('0.326'); // equal to 0.80
    expect(table6_3.printed.factors.Mn[row('0.55')]).toBe(entry('t63-mn-055').printed);
    expect(table6_3.printed.factors.Ni[row('0.90')]).toBe(entry('t63-ni-090').printed);
    expect(table6_2.rows.find((r) => r.aisi === '51XX')!.printedAlloyContent).toBe(entry('t62-cr-typo').printed);
    const crLine = exampleAisi8640.maximum.printedFactors.find((f) => f.element === 'Cr')!;
    expect(crLine.printed).toBe(entry('ex8640-cr-factor').printed);
    expect(exampleAisi8640.maximum.printedBaseDI).toBe(entry('ex8640-base-max').printed);
    expect(exampleAisi8640.minimum.printedBaseDI).toBe(entry('ex8640-base-min').printed);
    expect(exampleAisi8640.maximum.printedDI).toBe(entry('ex8640-product-max').printed);
    expect(exampleP118.printedFactors.find((f) => f.element === 'Cr')!.printed).toBe(entry('ex118-cr-factor').printed);
    expect(exampleP118.printedFactors.find((f) => f.element === 'Ni')!.printed).toBe(entry('ex118-ni-factor').printed);
  });

  it('table-pattern expectations follow from the neighbouring cells', () => {
    const mn = table6_3.factors.Mn;
    expect(mn[row('0.50')]! + (mn[row('0.60')]! - mn[row('0.50')]!) / 2).toBeCloseTo(entry('t63-mn-055').expected as number, 3);
    const gs6 = table6_3.baseDI[6];
    expect((gs6[row('0.80')]! + gs6[row('0.90')]!) / 2).toBeCloseTo(entry('t63-gs6-c085').expected as number, 3);
    // grain size 6/7 ratio of the neighbouring rows applied to grain size 7 at 0.50
    const ratio = (gs6[row('0.45')]! / table6_3.baseDI[7][row('0.45')]! + gs6[row('0.55')]! / table6_3.baseDI[7][row('0.55')]!) / 2;
    expect(ratio * table6_3.baseDI[7][row('0.50')]!).toBeCloseTo(entry('t63-gs6-c050').expected as number, 2);
    const ni = table6_3.factors.Ni;
    expect((ni[row('0.85')]! + ni[row('0.95')]!) / 2).toBeCloseTo(entry('t63-ni-090').expected as number, 3);
  });

  it('AISI 8640 worked example: the factor list, the base values and the products', () => {
    const max = exampleAisi8640.maximum;
    const crTable = table6_3.factors.Cr[row('0.60')]!;
    expect(max.printedProduct).toContain(crTable); // the product uses the table value 2.296
    expect(entry('ex8640-cr-factor').expected).toBe(crTable);
    // base DI interpolated in Table 6.3 (grain size 8) at the stated carbon limits
    const c = table6_3.percent;
    expect(interpolateTable(c, table6_3.baseDI[8], 0.43)!).toBeCloseTo(entry('ex8640-base-max').expected as number, 4);
    expect(interpolateTable(c, table6_3.baseDI[8], 0.38)!).toBeCloseTo(entry('ex8640-base-min').expected as number, 4);
    // arithmetic of the printed product lines
    expect(product(max.printedProduct)).toBeCloseTo(entry('ex8640-product-max').expected as number, 2);
    expect(product(exampleAisi8640.minimum.printedProduct)).toBeCloseTo(exampleAisi8640.minimum.printedDI, 2);
    // factor lists other than the Cr line match Table 6.3
    for (const side of [exampleAisi8640.maximum, exampleAisi8640.minimum]) {
      for (const f of side.printedFactors) {
        if (side === exampleAisi8640.maximum && f.element === 'Cr') continue;
        expect(interpolateTable(c, table6_3.factors[f.element], f.wt), `${f.element} ${f.wt}`).toBeCloseTo(f.printed, 3);
      }
    }
  });

  it('p.118 example: arithmetic holds, but Cr and Ni are not what Fig 6.12 shows', () => {
    const e = exampleP118;
    expect(product([e.printedBaseDI, ...e.printedFactors.map((f) => f.printed)])).toBeCloseTo(e.printedDI, 2);
    // base 0.22 and Mn 3.00 agree with the figures
    expect(interpolateY(curve(fig6_11, 'GS8'), 0.5)!).toBeCloseTo(0.22, 2);
    expect(interpolateY(curve(fig6_12, 'Mn'), 0.6)!).toBeCloseTo(3.0, 1);
    const cr = entry('ex118-cr-factor');
    expect(interpolateY(curve(fig6_12, 'Cr'), 1.0)!).toBeCloseTo(cr.measured!.value, 2);
    expect(table6_3.factors.Cr[row('1.00')]).toBe(cr.expected);
    expect(interpolateY(curve(fig6_12, 'Ni'), 2.0)!).toBeCloseTo(entry('ex118-ni-factor').measured!.value, 2);
  });

  it('measured values quoted in the audit are reproduced from the digitized figures', () => {
    const m = (id: string) => entry(id).measured!;
    expect(Math.abs(interpolateY(curve(fig6_11, 'GS6'), 0.5)! - m('t63-gs6-c050').value)).toBeLessThan(0.001);
    expect(Math.abs(interpolateY(curve(fig6_11, 'GS6'), 0.85)! - m('t63-gs6-c085').value)).toBeLessThan(0.001);
    expect(Math.abs(interpolateY(curve(fig6_12, 'Mn'), 0.55)! - m('t63-mn-055').value)).toBeLessThan(0.01);
    expect(Math.abs(interpolateY(curve(fig6_12, 'Cr'), 1.0)! - m('fig612-cr-vs-table').value)).toBeLessThan(0.01);
    expect(Math.abs(interpolateX(curve(fig6_6, 'Hinf'), 1.0)! - m('fig66-hinf-line').value)).toBeLessThan(0.002);
    expect(Math.abs(interpolateY(curve(fig6_8, 'Hinf'), 2.5)! - m('fig68-construction').value)).toBeLessThan(0.01);
    expect(Math.abs(maxTrendViolation(curve(fig6_10a, 'centre'), 'increasing') - m('fig610a-centre-dip').value)).toBeLessThan(0.002);
  });
});

describe('audit housekeeping (phase 2)', () => {
  it('severity: major when it can change a displayed result, minor otherwise', () => {
    const major = audit.filter((a) => a.severity === 'major').map((a) => a.id).sort();
    expect(major).toEqual(
      [
        't63-gs6-c050', 't63-gs6-c085', 't63-mn-055',
        'ex8640-cr-factor', 'ex8640-base-max', 'ex8640-base-min', 'ex8640-product-max',
        'ex118-cr-factor', 'ex118-ni-factor', 'ex118-di-app',
        'fig612-cr-vs-table', 'fig66-hinf-line', 'fig610a-centre-dip', 'fig69a-6165-carbon',
      ].sort(),
    );
    const minor = audit.filter((a) => a.severity === 'minor').map((a) => a.id).sort();
    expect(minor).toEqual(['t63-ni-090', 't63-cr-format', 't62-cr-typo', 'notation-base-dc', 'fig68-construction', 'fig69-mm-labels'].sort());
  });

  it('every audited Table 6.3 cell points at its printed value', () => {
    for (const a of audit.filter((x) => x.cell)) {
      const c = a.cell!;
      const col = c.column.startsWith('GS') ? table6_3.printed.baseDI[Number(c.column.slice(2)) as 6 | 7 | 8] : table6_3.printed.factors[c.column as 'Mn'];
      expect(col[row(c.row)]).toBe(a.printed);
    }
  });

  it('Fig 6.9: each labelled tick is calibrated as an exact quarter inch; the printed label is kept', () => {
    for (const f of [fig6_9a, fig6_9b]) {
      expect(f.x.unit).toBe('mm');
      expect(f.x.ticks.map((t) => t.label)).toEqual(['0', '6', '12', '18', '25', '31', '37', '43', '50']);
      f.x.ticks.forEach((t, k) => expect(t.value).toBeCloseTo((k * 25.4) / 4, 9));
    }
  });
});
