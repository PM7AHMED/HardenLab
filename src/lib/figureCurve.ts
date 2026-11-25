/**
 * Lookups on one digitized Jominy curve of a book figure (e.g. Fig 6.9(a)), with positions in inches.
 * Never extrapolates: outside the drawn range the value is null (with the bound the curve's end implies).
 */
import type { DigitizedFigure } from '../data/types';
import { ar } from './arabicText';
import { FORMULAS } from './formulas';
import { lookupX, lookupY, type Point } from './interp';
import { hardness50M } from './jominy';
import { fmt, mergeProvenance, mergeWarnings, nullResult, warn, type ProvenanceItem, type Result } from './result';
import { toInches } from './units';

export interface FigureCurveInches {
  figure: DigitizedFigure;
  curveKey: string;
  /** [position in inches, HRC] */
  points: readonly Point[];
}

export function figureProvenance(fig: DigitizedFigure, noteAr?: string): ProvenanceItem {
  return {
    badge: 'book-figure',
    source: fig.source,
    uncertainty: { x: fig.uncertainty.x, y: fig.uncertainty.y, xUnit: fig.x.unit, yUnit: fig.y.unit },
    ...(noteAr ? { noteAr } : {}),
  };
}

const curveNote = (c: FigureCurveInches) => {
  const label = c.figure.curves.find((k) => k.key === c.curveKey)?.label ?? c.curveKey;
  return ar(`منحنى ${label}`);
};

/** [first, last] drawn position of the curve, inches. */
export function drawnRangeIn(c: FigureCurveInches): [number, number] {
  const xs = c.points.map((p) => p[0]);
  return [Math.min(...xs), Math.max(...xs)];
}

/** HRC read on the curve at a position (inches). */
export function curveHardnessAt(c: FigureCurveInches, positionIn: number): Result {
  const prov = [figureProvenance(c.figure, curveNote(c))];
  const L = lookupY(c.points, positionIn, 'decreasing');
  if (L.value == null) {
    const [a, b] = drawnRangeIn(c);
    return nullResult('HRC', [warn('OUT_OF_BOOK_RANGE', `الموضع خارج الجزء المرسوم من المنحنى (من ${fmt(a, 3)} in إلى ${fmt(b, 3)} in)`, { source: c.figure.source })], prov, {
      ...(L.lower !== undefined ? { lower: L.lower } : {}),
      ...(L.upper !== undefined ? { upper: L.upper } : {}),
    });
  }
  return { value: L.value, unit: 'HRC', provenance: prov, warnings: [] };
}

export interface HalfMartensiteOnCurve extends Result {
  /** HRC of 50% martensite at the curve's carbon */
  hardness: Result;
}

/** Position (inches) where the curve falls to the 50% martensite hardness of its carbon content. */
export function curveHalfMartensite(c: FigureCurveInches, carbonWt: number): HalfMartensiteOnCurve {
  const h = hardness50M(carbonWt);
  if (h.value == null) return { ...nullResult('in', h.warnings, h.provenance), hardness: h };
  const L = lookupX(c.points, h.value, 'decreasing');
  const prov = mergeProvenance(
    [{ badge: 'computed', formula: FORMULAS.halfMartensiteOnCurve(h.value) }],
    [figureProvenance(c.figure, curveNote(c))],
    h.provenance,
  );
  if (L.value == null) {
    const w = warn('OUT_OF_BOOK_RANGE', `لا يبلغ الجزء المرسوم من المنحنى ${fmt(h.value, 1)} HRC`, { source: c.figure.source });
    return {
      ...nullResult('in', mergeWarnings(h.warnings, [w]), prov, { ...(L.lower !== undefined ? { lower: L.lower } : {}), ...(L.upper !== undefined ? { upper: L.upper } : {}) }),
      hardness: h,
    };
  }
  return { value: L.value, unit: 'in', provenance: prov, warnings: h.warnings, hardness: h };
}

/** Evenly spaced samples (position inches, HRC) inside the drawn range, for drawing a ramp. */
export function sampleCurve(c: FigureCurveInches, n = 64): { positionIn: number; hrc: number }[] {
  const [a, b] = drawnRangeIn(c);
  const out: { positionIn: number; hrc: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x = a + ((b - a) * i) / (n - 1);
    const y = lookupY(c.points, x).value;
    if (y != null) out.push({ positionIn: x, hrc: y });
  }
  return out;
}

/** Build the inch-based curve of a digitized figure (data keeps its printed axis unit). */
export function figureCurveInches(fig: DigitizedFigure, curveKey: string): FigureCurveInches {
  const curve = fig.curves.find((k) => k.key === curveKey);
  if (!curve) throw new Error(`no curve '${curveKey}' in ${fig.id}`);
  return { figure: fig, curveKey, points: curve.points.map(([x, y]) => [toInches(x, fig.x.unit), y] as const) };
}
