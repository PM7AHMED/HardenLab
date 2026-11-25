/**
 * The AISI 4145H hardenability band of Figure 6.9(b), p.115: each reading is placed inside or outside
 * the band drawn in the book. Positions in inches; the limits are read on the digitized curves
 * (never extrapolated: outside the drawn range the reading is 'not-covered').
 */
import { fig6_9b } from '../data/book/fig6_9b';
import { curveHardnessAt, drawnRangeIn, figureCurveInches, figureProvenance } from './figureCurve';
import { FORMULAS } from './formulas';
import { lookupY } from './interp';
import type { ProvenanceItem, Result } from './result';
import { inchesToSixteenths } from './units';

export type BandStatus = 'inside' | 'edge' | 'above' | 'below' | 'not-covered';

export interface BandCheck {
  status: BandStatus;
  lower: Result;
  upper: Result;
  provenance: ProvenanceItem[];
}

const upperCurve = figureCurveInches(fig6_9b, 'upper');
const lowerCurve = figureCurveInches(fig6_9b, 'lower');
/** reading uncertainty of the figure in HRC: a reading this close to a limit is 'on the edge' */
export const BAND_EDGE_HRC = fig6_9b.uncertainty.y;

export const bandProvenance: ProvenanceItem[] = [
  { badge: 'computed', formula: FORMULAS.bandCheck(BAND_EDGE_HRC) },
  figureProvenance(fig6_9b),
];

export const bandSource = fig6_9b.source;
export const bandGrade = '4145H';

export function bandCheck(positionIn: number, hrc: number): BandCheck {
  const upper = curveHardnessAt(upperCurve, positionIn);
  const lower = curveHardnessAt(lowerCurve, positionIn);
  let status: BandStatus;
  if (upper.value == null || lower.value == null) status = 'not-covered';
  else if (hrc > upper.value + BAND_EDGE_HRC) status = 'above';
  else if (hrc < lower.value - BAND_EDGE_HRC) status = 'below';
  else if (hrc >= upper.value - BAND_EDGE_HRC || hrc <= lower.value + BAND_EDGE_HRC) status = 'edge';
  else status = 'inside';
  return { status, lower, upper, provenance: bandProvenance };
}

/** The band sampled on a common grid of Jominy positions (1/16 in) for drawing: [J, lower, upper]. */
export function bandSamples(n = 48): { J: number; lower: number; upper: number }[] {
  const [a1, b1] = drawnRangeIn(upperCurve);
  const [a2, b2] = drawnRangeIn(lowerCurve);
  const a = Math.max(a1, a2);
  const b = Math.min(b1, b2);
  const out: { J: number; lower: number; upper: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x = a + ((b - a) * i) / (n - 1);
    const lo = lookupY(lowerCurve.points, x).value;
    const hi = lookupY(upperCurve.points, x).value;
    if (lo != null && hi != null) out.push({ J: inchesToSixteenths(x), lower: lo, upper: hi });
  }
  return out;
}
