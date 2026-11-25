import { describe, expect, it } from 'vitest';
import { compareTableToCurve, largestDisagreement } from '../../lib/agreement';
import { interpolateX, interpolateY, maxTrendViolation } from '../../lib/interp';
import { audit } from '../audit';
import type { DigitizedFigure } from '../types';
import {
  allFigures,
  fig6_10a,
  fig6_10aCoolingRateScale,
  fig6_10b,
  fig6_10bCoolingRateScale,
  fig6_11,
  fig6_12,
  fig6_6,
  fig6_6Construction,
  fig6_8,
  fig6_8Construction,
  table6_3,
} from './index';

const curve = (f: DigitizedFigure, key: string) => {
  const c = f.curves.find((c) => c.key === key);
  if (!c) throw new Error(`${f.id}: no curve ${key}`);
  return c.points;
};
const auditIds = new Set(audit.map((a) => a.id));

/** documented drawing exceptions to monotonicity (each must exist in the audit) */
const MONOTONIC_EXCEPTIONS: Record<string, string> = { 'fig6_10a/centre': 'fig610a-centre-dip' };

describe('digitized figures: structure', () => {
  it.each(allFigures.map((f) => [f.id, f] as const))('%s: provenance, source page, uncertainty, >= 12 points per curve', (_id, f) => {
    expect(f.provenance).toBe('book-figure');
    expect(f.source.pdfPage).toBe(f.source.printedPage + 16);
    expect(f.uncertainty.x).toBeGreaterThan(0);
    expect(f.uncertainty.y).toBeGreaterThan(0);
    expect(f.curves.length).toBeGreaterThan(0);
    for (const c of f.curves) expect(c.points.length, `${f.id}/${c.key}`).toBeGreaterThanOrEqual(12);
    // calibration uses at least 3 labelled ticks per axis
    for (const ax of [f.x, f.y]) expect(ax.ticks.filter((t) => t.labelled && t.usedForCalibration).length).toBeGreaterThanOrEqual(3);
  });

  it('the expected figures and curve families are present', () => {
    expect(fig6_6.curves.map((c) => c.param)).toEqual([Infinity, 5, 2, 1, 0.5, 0.2, 0.1]);
    expect(fig6_11.curves.map((c) => c.param)).toEqual([4, 5, 6, 7, 8]);
    expect(fig6_12.curves.map((c) => c.param)).toEqual(['Mn', 'Cr', 'Mo', 'Si', 'Ni']);
    for (const f of [fig6_10a, fig6_10b]) expect(f.curves.map((c) => c.key)).toEqual(['surface', 'r34', 'r12', 'centre']);
  });

  it('Fig 6.10: the non-linear Jominy axis is calibrated from every labelled tick, and the tick table is stored', () => {
    const labelled = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 24, 32, 48];
    for (const f of [fig6_10a, fig6_10b]) {
      expect(f.x.calibration).toBe('piecewise-linear');
      const used = f.x.ticks.filter((t) => t.labelled && t.usedForCalibration).map((t) => t.value);
      expect(used).toEqual(labelled);
      // positions strictly increase with value
      const ticks = f.x.ticks.filter((t) => t.usedForCalibration);
      for (let k = 1; k < ticks.length; k++) expect(ticks[k]!.pt).toBeGreaterThan(ticks[k - 1]!.pt);
    }
  });

  it('Fig 6.10: cooling-rate scale (700 °C) sits on the expected Jominy positions', () => {
    for (const scale of [fig6_10aCoolingRateScale, fig6_10bCoolingRateScale]) {
      expect(scale.map((m) => m.rateCPerS)).toEqual([270, 170, 70, 30, 15, 9, 6, 4, 2]);
      const at = (r: number) => scale.find((m) => m.rateCPerS === r)!.J;
      expect(at(270)).toBeCloseTo(1, 0);
      expect(at(170)).toBeCloseTo(2, 0);
      expect(at(70)).toBeCloseTo(4, 0);
      expect(at(30)).toBeCloseTo(6, 0);
      expect(at(15)).toBeCloseTo(9, 0);
      expect(at(9)).toBeCloseTo(12, 0);
      // rate falls as the Jominy position grows
      for (let k = 1; k < scale.length; k++) expect(scale[k]!.J).toBeGreaterThan(scale[k - 1]!.J);
    }
  });
});

describe('digitized figures: monotonic in the direction the figure shows', () => {
  const cases = allFigures.flatMap((f) => f.curves.map((c) => [`${f.id}/${c.key}`, f, c] as const));
  it.each(cases)('%s', (name, f, c) => {
    const violation = maxTrendViolation(c.points, c.trend);
    // point-to-point tolerance: half the stroke width (calibration errors shift neighbours together)
    const tol = f.uncertainty.components.yStrokeHalfWidth;
    const exception = MONOTONIC_EXCEPTIONS[name];
    if (exception) {
      expect(auditIds.has(exception)).toBe(true);
      expect(violation).toBeGreaterThan(tol); // the drawn dip is real and recorded in the audit
      expect(violation).toBeLessThan(0.05);
    } else {
      expect(violation).toBeLessThanOrEqual(tol);
    }
  });
});

describe("digitized figures reproduce the book's own examples", () => {
  it('Fig 6.6: Dc = 1 in with H = 5 gives DI = 1.2 in (+/- 0.1)', () => {
    const di = interpolateX(curve(fig6_6, 'H5.0'), 1.0)!;
    expect(di).toBeGreaterThan(1.1);
    expect(di).toBeLessThan(1.3);
    // the book's own dashed construction line reads the same
    expect(fig6_6Construction.readX).toBeCloseTo(1.2, 0);
  });

  it('Fig 6.8: 5/32 in (2.5 sixteenths) gives DI = 1.4 in (+/- 0.1)', () => {
    const di = interpolateY(curve(fig6_8, 'Hinf'), 2.5)!;
    expect(Math.abs(di - 1.4)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(fig6_8Construction.readY - 1.4)).toBeLessThanOrEqual(0.1);
  });

  it('Fig 6.6: the H = ∞ curve gives DI = Dc (+/- 3%) for Dc >= 1.5 in; the drawn deviation below is audited', () => {
    const pts = curve(fig6_6, 'Hinf');
    for (const Dc of [1.5, 2, 2.5, 3, 3.5, 3.9]) {
      const di = interpolateX(pts, Dc)!;
      expect(Math.abs(di / Dc - 1), `Dc = ${Dc}`).toBeLessThanOrEqual(0.03);
    }
    // below 1.5 in the drawing departs from DI = Dc (line does not pass through the origin)
    const at1 = interpolateX(pts, 1.0)!;
    const entry = audit.find((a) => a.id === 'fig66-hinf-line')!;
    expect(at1).toBeCloseTo(entry.measured!.value, 2);
    expect(Math.abs(at1 - 1.0)).toBeLessThanOrEqual(0.07);
  });
});

describe('Table 6.3 against the figures', () => {
  it('Table 6.3 and Fig 6.12 agree inside the table range (+/- 5%), except the audited Cr 0.85-1.00 cells', () => {
    const rows = table6_3.percent;
    const all: { element: string; x: number; table: number; curve: number; relative: number }[] = [];
    for (const el of ['Mn', 'Si', 'Ni', 'Cr', 'Mo'] as const) {
      for (const r of compareTableToCurve(rows, table6_3.factors[el], curve(fig6_12, el))) all.push({ element: el, ...r });
    }
    expect(all.length).toBeGreaterThan(80); // Mn stops at 0.84 wt% where the drawn line leaves the plot
    const outside = all.filter((r) => Math.abs(r.relative) > 0.05);
    expect(outside.map((r) => `${r.element} ${r.x.toFixed(2)}`)).toEqual(['Cr 0.85', 'Cr 0.90', 'Cr 0.95', 'Cr 1.00']);
    expect(auditIds.has('fig612-cr-vs-table')).toBe(true);
    const worst = largestDisagreement(all)!;
    console.info(`Table 6.3 vs Fig 6.12, largest disagreement: ${worst.element} ${worst.x} wt%: table ${worst.table}, figure ${worst.curve.toFixed(3)} (${(100 * worst.relative).toFixed(1)}%)`);
    expect(worst.element).toBe('Cr');
    expect(worst.x).toBe(1);
    expect(worst.relative).toBeCloseTo(-0.054, 2);
    const worstInsideBand = largestDisagreement(all.filter((r) => Math.abs(r.relative) <= 0.05))!;
    console.info(`  largest within +/-5%: ${worstInsideBand.element} ${worstInsideBand.x} wt% (${(100 * worstInsideBand.relative).toFixed(1)}%)`);
  });

  it('Table 6.3 and Fig 6.11 agree for grain sizes 6-8 (+/- 5%), except the audited cell GS6 0.50% C', () => {
    const all: { gs: number; x: number; table: number; curve: number; relative: number }[] = [];
    for (const gs of [6, 7, 8] as const) {
      for (const r of compareTableToCurve(table6_3.percent, table6_3.baseDI[gs], curve(fig6_11, `GS${gs}`))) all.push({ gs, ...r });
    }
    expect(all.length).toBeGreaterThanOrEqual(30); // the figure covers about 0.30-0.90% C
    const outside = all.filter((r) => Math.abs(r.relative) > 0.05);
    expect(outside.map((r) => `GS${r.gs} ${r.x.toFixed(2)}`)).toEqual(['GS6 0.50']);
    expect(auditIds.has('t63-gs6-c050')).toBe(true);
    const worst = largestDisagreement(all)!;
    const worstOther = largestDisagreement(all.filter((r) => Math.abs(r.relative) <= 0.05))!;
    console.info(
      `Table 6.3 vs Fig 6.11, largest disagreement: GS${worst.gs} ${worst.x}% C: table ${worst.table}, figure ${worst.curve.toFixed(4)} (${(100 * worst.relative).toFixed(1)}%); ` +
        `largest among the other cells: GS${worstOther.gs} ${worstOther.x}% C (${(100 * worstOther.relative).toFixed(1)}%)`,
    );
    expect(worst.relative).toBeCloseTo(0.117, 2);
    expect(Math.abs(worstOther.relative)).toBeLessThan(0.05);
  });
});
