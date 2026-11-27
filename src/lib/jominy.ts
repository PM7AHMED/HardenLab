/**
 * Jominy end-quench analysis (book Section 6.3.2, Figures 6.8 and 6.10, p.114-116; lecture 04 p.4 and p.7).
 * Positions are in sixteenths of an inch (J); readings in mm are converted through units.ts.
 */
import { bookFacts } from '../data/book/bookFacts';
import { fig6_10a, fig6_10aCoolingRateScale } from '../data/book/fig6_10a';
import { fig6_8 } from '../data/book/fig6_8';
import { table6_1 } from '../data/book/table6_1';
import { halfMartensiteHardness, jominyCoolingRates } from '../data/lecture/lecture04';
import { dcFromDI, dcFromDIChart, type GrossmannResult } from './grossmann';
import { lookupTable, lookupX, lookupY } from './interp';
import { FORMULAS } from './formulas';
import { info, mergeProvenance, mergeWarnings, nullResult, warn, type EngineWarning, type ProvenanceItem, type Result } from './result';
import { inchesToSixteenths, mmToInches } from './units';
import { engineAr } from '../i18n/ar';

const rc54 = bookFacts.find((f) => f.id === 'rc54-half-martensite-0.8C')!;
const BOOK_C = 0.8;
const BOOK_HRC = rc54.values.find((v) => v.unit === 'HRC')!.value; // 54
const LECTURE_ROWS = halfMartensiteHardness.rows;
const LECTURE_C_MIN = LECTURE_ROWS[0].carbon;
const LECTURE_C_MAX = LECTURE_ROWS[LECTURE_ROWS.length - 1]!.carbon;

const lectureProv: ProvenanceItem = { badge: 'lecture', source: halfMartensiteHardness.source };
const bookProv: ProvenanceItem = { badge: rc54.provenance, source: rc54.source };

/* ------------------------------------------------------------------ */
/* hardness of 50% martensite                                         */
/* ------------------------------------------------------------------ */

/**
 * HRC of a 50% martensite structure at carbon C (wt%).
 * 0.20-0.60: lecture 04 table (ASTM A255 values); 0.80: book, Rc 54 (p.114); linear between 0.60 and 0.80
 * with both sources shown; outside 0.20-0.80: null.
 */
export function hardness50M(C: number): Result {
  const unit = 'HRC';
  if (!Number.isFinite(C) || C < LECTURE_C_MIN - 1e-12 || C > BOOK_C + 1e-12)
    return nullResult(unit, [
      warn('OUT_OF_BOOK_RANGE', engineAr.h50OutOfSources(LECTURE_C_MIN, BOOK_C)),
    ]);
  if (Math.abs(C - BOOK_C) < 1e-12) return { value: BOOK_HRC, unit, provenance: [bookProv], warnings: [] };
  if (C <= LECTURE_C_MAX + 1e-12) {
    const L = lookupTable(
      LECTURE_ROWS.map((r) => r.carbon),
      LECTURE_ROWS.map((r) => r.hrc),
      C,
    );
    const prov: ProvenanceItem[] = L.rows.length === 1 ? [lectureProv] : [{ badge: 'computed', formula: FORMULAS.h50LectureRows() }, lectureProv];
    return {
      value: L.value,
      unit,
      provenance: prov,
      warnings: [info('SECONDARY_SOURCE', engineAr.h50FromLecture, { source: halfMartensiteHardness.source })],
    };
  }
  const h0 = LECTURE_ROWS[LECTURE_ROWS.length - 1]!.hrc;
  const value = h0 + ((BOOK_HRC - h0) * (C - LECTURE_C_MAX)) / (BOOK_C - LECTURE_C_MAX);
  return {
    value,
    unit,
    provenance: [
      { badge: 'computed', formula: FORMULAS.h50BetweenSources(h0, LECTURE_C_MAX, BOOK_HRC, BOOK_C) },
      lectureProv,
      bookProv,
    ],
    warnings: [info('SECONDARY_SOURCE', engineAr.h50BetweenSources(LECTURE_C_MAX, BOOK_C))],
  };
}

/* ------------------------------------------------------------------ */
/* readings -> J50                                                    */
/* ------------------------------------------------------------------ */

export type PositionUnit = 'sixteenths' | 'mm';

export interface JominyReading {
  position: number;
  hrc: number;
}

export interface J50Result extends Result {
  /** '=' exact crossing; '>' every reading is above (deep hardening); '<' the first reading is already below (shallow) */
  relation: '=' | '>' | '<' | null;
  /** readings sorted and converted to sixteenths of an inch */
  readings: { J: number; hrc: number }[];
  hardness50M: Result;
  /** the two readings the crossing was interpolated between */
  between?: [{ J: number; hrc: number }, { J: number; hrc: number }];
  /**
   * when those two readings are more than 1/16 in apart: J50 is known only to +/- half their gap
   * (wider spacing far from the quenched end is normal practice, so this is precision, not a warning)
   */
  precision?: { plusMinus: number; between: [number, number] };
}

/** readings further apart than this (1/16 in) give J50 a stated precision */
export const PRECISION_GAP = 1;
/** fewer readings than this give a FEW_READINGS warning (app plausibility check, not a source value) */
export const MIN_READINGS = 6;
/** readings outside this HRC range are flagged as unusual (app plausibility check, not a source value) */
export const READING_HRC_RANGE = [20, 70] as const;

export function analyse(readings: readonly JominyReading[], C: number, unit: PositionUnit = 'sixteenths'): J50Result {
  const toJ = (p: number) => (unit === 'mm' ? inchesToSixteenths(mmToInches(p)) : p);
  const pts = readings.map((r) => ({ J: toJ(r.position), hrc: r.hrc })).sort((a, b) => a.J - b.J);
  const h50 = hardness50M(C);
  const warnings: EngineWarning[] = [];

  // 'fewer than 6 readings' only for 1-5 readings; with none there is nothing to qualify yet
  if (pts.length > 0 && pts.length < MIN_READINGS) warnings.push(warn('FEW_READINGS', engineAr.fewReadings(pts.length, MIN_READINGS)));
  for (const p of pts)
    if (p.hrc < READING_HRC_RANGE[0] || p.hrc > READING_HRC_RANGE[1]) warnings.push(warn('HRC_OUT_OF_RANGE', engineAr.hrcOutOfRange(p.hrc, p.J, ...READING_HRC_RANGE), { at: [p.J] }));
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    if (Math.abs(b.J - a.J) < 1e-9) warnings.push(warn('DUPLICATE_POSITION', engineAr.duplicatePosition(a.J), { at: [a.J] }));
    if (b.hrc - a.hrc > 2)
      warnings.push(
        warn('READING_RISE', engineAr.readingRise(b.hrc - a.hrc, a.J, b.J), { at: [b.J] }),
      );
  }

  const base = { unit: '1/16 in', readings: pts, hardness50M: h50 };
  if (h50.value == null || pts.length === 0)
    return { ...nullResult('1/16 in', mergeWarnings(warnings, h50.warnings)), ...base, relation: null };
  const target = h50.value;
  const prov = mergeProvenance([{ badge: 'computed', formula: FORMULAS.j50Crossing(target) }], h50.provenance);
  const w = mergeWarnings(warnings, h50.warnings);

  if (pts[0]!.hrc < target) {
    w.push(warn('SHALLOW_HARDENING', engineAr.shallowHardening(target, pts[0]!.J)));
    return { value: null, provenance: prov, warnings: w, bound: { upper: pts[0]!.J }, ...base, relation: '<' };
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    if (a.hrc >= target && b.hrc < target) {
      const J = a.J + ((a.hrc - target) / (a.hrc - b.hrc)) * (b.J - a.J);
      const gap = b.J - a.J;
      if (gap > PRECISION_GAP + 1e-9)
        return {
          value: J,
          provenance: [...prov, { badge: 'computed', formula: FORMULAS.j50Precision() }],
          warnings: w,
          ...base,
          relation: '=',
          between: [a, b],
          precision: { plusMinus: gap / 2, between: [a.J, b.J] },
        };
      return { value: J, provenance: prov, warnings: w, ...base, relation: '=', between: [a, b] };
    }
  }
  const last = pts[pts.length - 1]!;
  w.push(warn('DEEP_HARDENING', engineAr.deepHardening(target, last.J)));
  return { value: null, provenance: prov, warnings: w, bound: { lower: last.J }, ...base, relation: '>' };
}

/* ------------------------------------------------------------------ */
/* Figure 6.8: J <-> DI (ideal quench)                                */
/* ------------------------------------------------------------------ */

const fig68Curve = fig6_8.curves[0]!.points;
const fig68Prov: ProvenanceItem = {
  badge: 'book-figure',
  source: fig6_8.source,
  uncertainty: { x: fig6_8.uncertainty.x, y: fig6_8.uncertainty.y, xUnit: fig6_8.x.unit, yUnit: fig6_8.y.unit },
};

const boundOf = (L: { lower?: number; upper?: number }) =>
  L.lower !== undefined || L.upper !== undefined ? { ...(L.lower !== undefined ? { lower: L.lower } : {}), ...(L.upper !== undefined ? { upper: L.upper } : {}) } : undefined;

/** DI (in) for a 50% martensite point at Jominy position J (1/16 in), Figure 6.8. */
export function diFromJominy(J: number): Result {
  const L = lookupY(fig68Curve, J, 'increasing');
  if (L.value == null)
    return nullResult('in', [warn('OUT_OF_BOOK_RANGE', engineAr.fig68JOut(J), { source: fig6_8.source })], [fig68Prov], boundOf(L));
  return { value: L.value, unit: 'in', provenance: [fig68Prov], warnings: [] };
}

/** Jominy position (1/16 in) of the 50% martensite point for an ideal diameter DI (in), Figure 6.8. */
export function jominyFromDI(DI: number): Result {
  const L = lookupX(fig68Curve, DI, 'increasing');
  if (L.value == null)
    return nullResult('1/16 in', [warn('OUT_OF_BOOK_RANGE', engineAr.fig68DIOut(DI), { source: fig6_8.source })], [fig68Prov], boundOf(L));
  return { value: L.value, unit: '1/16 in', provenance: [fig68Prov], warnings: [] };
}

/* ------------------------------------------------------------------ */
/* Figure 6.10 top scale: cooling rate at 700 C                       */
/* ------------------------------------------------------------------ */

export interface CoolingRateResult extends Result {
  /** the lecture's table at the same position, for comparison only */
  lectureComparison: Result;
  lowConfidence: boolean;
}

const scale = fig6_10aCoolingRateScale.map((m) => [m.J, Math.log10(m.rateCPerS)] as const);

/** Cooling rate (°C/s at 700 °C) at Jominy position J from the top scale of Figure 6.10 (labels interpolated in log10 rate). */
export function coolingRateAt(J: number): CoolingRateResult {
  const L = lookupY(scale, J);
  const lec = lookupY(
    jominyCoolingRates.rows.map((r) => [r.sixteenths, Math.log10(r.rateCPerS)] as const),
    J,
  );
  const lectureComparison: Result =
    lec.value == null
      ? nullResult('°C/s', [warn('OUT_OF_BOOK_RANGE', engineAr.lectureRateOut)], [{ badge: 'lecture', source: jominyCoolingRates.source }])
      : {
          value: 10 ** lec.value,
          unit: '°C/s',
          provenance: [{ badge: 'lecture', source: jominyCoolingRates.source, noteAr: engineAr.comparisonOnlyNote }],
          warnings: [info('SECONDARY_SOURCE', engineAr.lectureRateComparison)],
        };
  const prov: ProvenanceItem[] = [
    { badge: 'computed', formula: FORMULAS.coolingRateLog() },
    {
      badge: 'book-figure',
      source: fig6_10a.source,
      uncertainty: { x: fig6_10a.uncertainty.x, y: 0, xUnit: '1/16 in', yUnit: '°C/s' },
      noteAr: engineAr.topScaleNote,
    },
  ];
  const lowConfidence = J > 20;
  if (L.value == null)
    return { ...nullResult('°C/s', [warn('OUT_OF_BOOK_RANGE', engineAr.topScaleOut(J), { source: fig6_10a.source })], prov), lectureComparison, lowConfidence };
  const warnings: EngineWarning[] = [];
  if (lowConfidence)
    warnings.push(warn('LOW_CONFIDENCE', engineAr.above20Uncertainty(fig6_10a.uncertainty.xAbove20 ?? 0), { source: fig6_10a.source }));
  return { value: 10 ** L.value, unit: '°C/s', provenance: prov, warnings, lectureComparison, lowConfidence };
}

/* ------------------------------------------------------------------ */
/* chain: readings -> J50 -> DI -> Dc                                 */
/* ------------------------------------------------------------------ */

export interface MediumDc {
  H: number;
  medium: string;
  mediumAr: string;
  stateAr: string | null;
  dc: GrossmannResult;
}

export interface JominyChain {
  j50: J50Result;
  di: Result;
  /** Dc for the H the user chose */
  dcChosen: GrossmannResult | null;
  /** Dc for every oil and water quench of Table 6.1 */
  dcByMedium: MediumDc[];
}

/** Monotone propagation of a bound through an increasing function. */
function propagate(r: Result, f: (x: number) => Result): Result {
  if (r.value != null) return f(r.value);
  const lo = r.bound?.lower !== undefined ? f(r.bound.lower) : null;
  const hi = r.bound?.upper !== undefined ? f(r.bound.upper) : null;
  const lower = lo ? (lo.value ?? lo.bound?.lower) : undefined;
  const upper = hi ? (hi.value ?? hi.bound?.upper) : undefined;
  const bound = { ...(lower !== undefined ? { lower } : {}), ...(upper !== undefined ? { upper } : {}) };
  const unit = lo?.unit ?? hi?.unit ?? '';
  return nullResult(unit, mergeWarnings(lo?.warnings ?? [], hi?.warnings ?? []), mergeProvenance(lo?.provenance ?? [], hi?.provenance ?? []), bound);
}

const OIL_WATER = /oil|water|brine/i;

const precisionProv: ProvenanceItem = { badge: 'computed', formula: FORMULAS.j50Precision() };

/** DI read at J50 - u and J50 + u (Figure 6.8) when J50 carries a precision; omitted if either end is off the curve. */
function withRange(di: Result, j50: J50Result): Result {
  if (di.value == null || j50.value == null || !j50.precision) return di;
  const u = j50.precision.plusMinus;
  const lo = diFromJominy(j50.value - u).value;
  const hi = diFromJominy(j50.value + u).value;
  return lo != null && hi != null ? { ...di, range: [lo, hi], provenance: [...di.provenance, precisionProv] } : di;
}

export function jominyChain(readings: readonly JominyReading[], C: number, H: number | null, unit: PositionUnit = 'sixteenths'): JominyChain {
  const j50 = analyse(readings, C, unit);
  const di = withRange(propagate(j50, diFromJominy), j50);
  const dcAt = (h: number): GrossmannResult => {
    if (di.value != null) {
      const dc = dcFromDI(di.value, h);
      if (!di.range || dc.value == null) return dc;
      const lo = dcFromDIChart(di.range[0], h);
      const hi = dcFromDIChart(di.range[1], h);
      return lo != null && hi != null ? { ...dc, range: [lo, hi], provenance: [...dc.provenance, precisionProv] } : dc;
    }
    const r = propagate(di, (x) => dcFromDI(x, h));
    return { ...r, H: h, crossCheck: { model: null, difference: null, provenance: { badge: 'computed', formula: FORMULAS.notEvaluatedForBound() } }, curvesUsed: [] };
  };
  const dcByMedium = table6_1.rows
    .filter((r) => OIL_WATER.test(r.medium))
    .map((r) => ({ H: r.H, medium: r.medium, mediumAr: r.mediumAr, stateAr: r.stateAr, dc: dcAt(r.H) }));
  return { j50, di, dcChosen: H == null ? null : dcAt(H), dcByMedium };
}
