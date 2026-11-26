/**
 * From a Jominy curve to a quenched round bar (book Figure 6.10(a)/(b), p.116).
 * For each radial position the figure gives the Jominy position that cools at the same rate; the
 * hardness there is read from the Jominy curve. Inverse lookups use the monotone envelope of each
 * drawn curve, so there is never more than one answer (audit fig610a-centre-dip).
 */
import { audit } from '../data/audit';
import { fig6_10a } from '../data/book/fig6_10a';
import { fig6_10b } from '../data/book/fig6_10b';
import type { DigitizedFigure } from '../data/types';
import { lookupX, lookupY, monotoneEnvelope, type Point } from './interp';
import { hardness50M } from './jominy';
import { inchesToSixteenths } from './units';
import { ar } from './arabicText';
import { FORMULAS } from './formulas';
import { fmt, info, mergeWarnings, nullResult, warn, type EngineWarning, type ProvenanceItem, type Result } from './result';

export type Medium = 'water' | 'oil';
export type BarPosition = 'surface' | 'r34' | 'r12' | 'centre';

export const BAR_POSITIONS: readonly BarPosition[] = ['surface', 'r34', 'r12', 'centre'];
/** radius of each position as a fraction of the bar radius R */
export const RADIUS_FRACTION: Record<BarPosition, number> = { surface: 1, r34: 0.75, r12: 0.5, centre: 0 };

const FIG: Record<Medium, DigitizedFigure> = { water: fig6_10a, oil: fig6_10b };
const dipAudit = audit.find((a) => a.id === 'fig610a-centre-dip')!;

/** A Jominy curve: [J (1/16 in), HRC] points and the steel's carbon content (wt%). */
export interface JominyCurve {
  points: readonly Point[];
  carbon: number;
}

export interface BarPoint {
  position: BarPosition;
  rFraction: number;
  rIn: number;
  /** equivalent Jominy position (1/16 in); null where the figure does not draw this position for this diameter */
  J: number | null;
  JBound?: { lower?: number; upper?: number };
  /** reading uncertainty of J (1/16 in) */
  JUncertainty: number;
  /** true when J is above 20, where Fig 6.10 is read with the larger uncertainty */
  lowConfidence: boolean;
  hardness: number | null;
  /** hardness read at J - u and J + u (within the Jominy data) */
  hardnessRange?: [number, number];
  atOrAbove50M: boolean | null;
  warnings: EngineWarning[];
}

export interface ProfileSample {
  xIn: number;
  rFraction: number;
  hrc: number | null;
  kind: 'chart' | 'interpolated';
}

export interface HalfMartensiteRing {
  status: 'through-hardened' | 'ring' | 'not-hardened' | 'unknown';
  /** radius of the 50% martensite ring (fraction of R and in); interpolated between chart points */
  rFraction?: number;
  rIn?: number;
  /** hardened depth from the surface (in) */
  depthIn?: number;
  interpolated: boolean;
}

export interface BarProfile {
  diameterIn: number;
  medium: Medium;
  points: BarPoint[];
  profile: ProfileSample[];
  ring: HalfMartensiteRing;
  hardness50M: Result;
}

/** diameter range covered by a panel of Figure 6.10 (any position drawn) */
export function barDiameterRange(medium: Medium): [number, number] {
  const ds = FIG[medium].curves.flatMap((c) => monotoneEnvelope(c.points, 'increasing').points.map((p) => p[1]));
  return [Math.min(...ds), Math.max(...ds)];
}

/** Jominy position equivalent to one radial position of a bar of diameter D (in). */
export function equivalentJominy(medium: Medium, position: BarPosition, diameterIn: number) {
  const fig = FIG[medium];
  const curve = fig.curves.find((c) => c.key === position)!;
  const L = lookupX(curve.points, diameterIn, 'increasing');
  const removedTop = Math.max(-Infinity, ...L.envelopeRemoved.map((p) => p[1]));
  const touchesDip = L.envelopeRemoved.length > 0 && diameterIn <= removedTop + 1e-9;
  return { ...L, touchesDip, figure: fig };
}

/* ---------- monotone cubic (Fritsch-Carlson) in radius ---------- */

function pchip(xs: number[], ys: number[], zeroSlopeAtStart: boolean): (x: number) => number {
  const n = xs.length;
  if (n === 1) return () => ys[0]!;
  const h = xs.slice(1).map((x, i) => x - xs[i]!);
  const d = h.map((hk, i) => (ys[i + 1]! - ys[i]!) / hk);
  const m: number[] = new Array(n).fill(0);
  m[0] = zeroSlopeAtStart ? 0 : d[0]!;
  m[n - 1] = d[n - 2]!;
  for (let k = 1; k < n - 1; k++) {
    const a = d[k - 1]!;
    const b = d[k]!;
    if (a * b <= 0) m[k] = 0;
    else {
      const w1 = 2 * h[k]! + h[k - 1]!;
      const w2 = h[k]! + 2 * h[k - 1]!;
      m[k] = (w1 + w2) / (w1 / a + w2 / b);
    }
  }
  return (x: number) => {
    let k = 0;
    while (k < n - 2 && x > xs[k + 1]!) k++;
    const t = (x - xs[k]!) / h[k]!;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[k]! + (t3 - 2 * t2 + t) * h[k]! * m[k]! + (-2 * t3 + 3 * t2) * ys[k + 1]! + (t3 - t2) * h[k]! * m[k + 1]!
    );
  };
}

/**
 * Hardness at the surface, 3/4 R, 1/2 R and centre of a round bar quenched in mildly agitated water or oil,
 * a symmetric profile for plotting, and the 50% martensite ring. Null outside the figure's diameter range.
 */
export function barHardness(jominy: JominyCurve, diameterIn: number, medium: Medium): Result<BarProfile> {
  const fig = FIG[medium];
  const figProv: ProvenanceItem = {
    badge: 'book-figure',
    source: fig.source,
    uncertainty: { x: fig.uncertainty.x, y: fig.uncertainty.y, xUnit: fig.x.unit, yUnit: fig.y.unit },
  };
  const conditions = info(
    'CHART_CONDITIONS',
    medium === 'water'
      ? 'الشكل 6.10(a) مرسوم لقضبان مستديرة مُخمَدة في ماء محرَّك تحريكًا خفيفًا؛ ظروف الإخماد الأخرى لا يغطيها هذا المخطط'
      : 'الشكل 6.10(b) مرسوم لقضبان مستديرة مُخمَدة في زيت محرَّك تحريكًا خفيفًا؛ ظروف الإخماد الأخرى لا يغطيها هذا المخطط',
    { source: fig.source },
  );
  const [dMin, dMax] = barDiameterRange(medium);
  if (!Number.isFinite(diameterIn) || diameterIn < dMin - 1e-9 || diameterIn > dMax + 1e-9)
    return nullResult(
      'HRC',
      [warn('OUT_OF_BOOK_RANGE', `القطر ${fmt(diameterIn, 3)} in خارج مدى الشكل ${fig.figure} أي من ${fmt(dMin, 2)} in إلى ${fmt(dMax, 2)} in`, { source: fig.source }), conditions],
      [figProv],
    );

  const jPts = [...jominy.points].sort((a, b) => a[0] - b[0]);
  const jMin = jPts[0]?.[0] ?? NaN;
  const jMax = jPts[jPts.length - 1]?.[0] ?? NaN;
  const hrcAt = (J: number) => lookupY(jPts, J).value;
  const h50 = hardness50M(jominy.carbon);
  const R = diameterIn / 2;
  const u20 = fig.uncertainty.xAbove20 ?? fig.uncertainty.x;

  const points: BarPoint[] = BAR_POSITIONS.map((position) => {
    const rFraction = RADIUS_FRACTION[position];
    const L = equivalentJominy(medium, position, diameterIn);
    const w: EngineWarning[] = [];
    if (L.touchesDip)
      w.push(
        info('AUDITED_VALUE', 'المنحنى المرسوم ينخفض قليلًا في بدايته؛ استُعمل الفرع الأبطأ تبريدًا حتى يكون للقطر جواب واحد', {
          auditId: dipAudit.id,
          source: dipAudit.source,
        }),
      );
    if (L.value == null) {
      const JBound = { ...(L.lower !== undefined ? { lower: L.lower } : {}), ...(L.upper !== undefined ? { upper: L.upper } : {}) };
      w.push(
        warn(
          'OUT_OF_BOOK_RANGE',
          L.upper !== undefined
            ? `الشكل لا يرسم هذا الموضع لقطر ${fmt(diameterIn, 3)} in؛ يبرد أسرع من موضع جوميني ${fmt(L.upper, 2)} فقط`
            : `الشكل لا يرسم هذا الموضع لقطر ${fmt(diameterIn, 3)} in؛ يبرد أبطأ من موضع جوميني ${fmt(L.lower ?? NaN, 2)}`,
          { source: fig.source },
        ),
      );
      return { position, rFraction, rIn: rFraction * R, J: null, JBound, JUncertainty: fig.uncertainty.x, lowConfidence: false, hardness: null, atOrAbove50M: null, warnings: w };
    }
    const J = L.value;
    const lowConfidence = J > 20;
    const u = lowConfidence ? u20 : fig.uncertainty.x;
    if (lowConfidence)
      w.push(warn('LOW_CONFIDENCE', `الموضع المكافئ J = ${fmt(J, 1)} فوق 20، حيث تبلغ عدم الدقة نحو ${fmt(u, 1)} من وحدات 1/16 in`, { source: fig.source }));
    const hardness = hrcAt(J);
    if (hardness == null)
      w.push(warn('OUT_OF_DATA_RANGE', `الموضع المكافئ J = ${fmt(J, 2)} خارج قراءات جوميني المدخلة (من ${fmt(jMin, 2)} إلى ${fmt(jMax, 2)})`));
    let hardnessRange: [number, number] | undefined;
    if (hardness != null) {
      const a = hrcAt(Math.max(J - u, jMin));
      const b = hrcAt(Math.min(J + u, jMax));
      if (a != null && b != null) hardnessRange = [Math.min(a, b, hardness), Math.max(a, b, hardness)];
    }
    const atOrAbove50M = hardness != null && h50.value != null ? hardness >= h50.value : null;
    return { position, rFraction, rIn: rFraction * R, J, JUncertainty: u, lowConfidence, hardness, ...(hardnessRange ? { hardnessRange } : {}), atOrAbove50M, warnings: w };
  });

  // profile in radius between the available chart points (monotone cubic; symmetric about the axis)
  const avail = points.filter((p) => p.hardness != null).sort((a, b) => a.rFraction - b.rFraction);
  const profile: ProfileSample[] = [];
  let shape: ((r: number) => number) | null = null;
  if (avail.length >= 1) {
    shape = pchip(
      avail.map((p) => p.rFraction),
      avail.map((p) => p.hardness!),
      avail[0]!.rFraction === 0,
    );
    const rLo = avail[0]!.rFraction;
    const rHi = avail[avail.length - 1]!.rFraction;
    const chartR = new Set(avail.map((p) => p.rFraction));
    const rs = Array.from({ length: 41 }, (_, i) => i / 40);
    for (const rf of BAR_POSITIONS.map((p) => RADIUS_FRACTION[p])) if (!rs.includes(rf)) rs.push(rf);
    rs.sort((a, b) => a - b);
    const half = rs.map((rf) => ({
      rFraction: rf,
      hrc: rf >= rLo - 1e-12 && rf <= rHi + 1e-12 ? shape!(rf) : null,
      kind: chartR.has(rf) ? ('chart' as const) : ('interpolated' as const),
    }));
    for (const s of [...half].reverse()) if (s.rFraction > 0) profile.push({ ...s, xIn: -s.rFraction * R });
    for (const s of half) profile.push({ ...s, xIn: s.rFraction * R });
  }

  // 50% martensite ring
  let ring: HalfMartensiteRing = { status: 'unknown', interpolated: false };
  if (h50.value != null && avail.length > 0 && shape) {
    const target = h50.value;
    const outer = [...avail].reverse(); // surface first
    const top = outer[0]!;
    if (outer.every((p) => p.hardness! >= target))
      ring = avail[0]!.rFraction === 0 ? { status: 'through-hardened', rFraction: 0, rIn: 0, depthIn: R, interpolated: false } : { status: 'unknown', interpolated: false };
    else if (top.hardness! < target) ring = top.rFraction === 1 ? { status: 'not-hardened', interpolated: false } : { status: 'unknown', interpolated: false };
    else {
      for (let i = 0; i < outer.length - 1; i++) {
        const a = outer[i]!;
        const b = outer[i + 1]!;
        if (a.hardness! >= target && b.hardness! < target) {
          let lo = b.rFraction;
          let hi = a.rFraction;
          for (let k = 0; k < 60; k++) {
            const m = 0.5 * (lo + hi);
            if (shape(m) >= target) hi = m;
            else lo = m;
          }
          const rf = 0.5 * (lo + hi);
          const known = top.rFraction === 1;
          ring = known
            ? { status: 'ring', rFraction: rf, rIn: rf * R, depthIn: R - rf * R, interpolated: true }
            : { status: 'unknown', rFraction: rf, rIn: rf * R, interpolated: true };
          break;
        }
      }
    }
  }

  const warnings = mergeWarnings([conditions], ...points.map((p) => p.warnings), h50.warnings);
  if (points.some((p) => p.lowConfidence))
    warnings.push(warn('LOW_CONFIDENCE', 'جزء من النتيجة يعتمد على مواضع جوميني فوق 20 في الشكل 6.10، فهو منخفض الثقة'));
  const provenance: ProvenanceItem[] = [
    figProv,
    { badge: 'computed', formula: FORMULAS.barEquivalent() },
    { badge: 'computed', formula: FORMULAS.barProfile(), noteAr: ar('الشكل بين النقاط تقريبي بالاستيفاء') },
    ...h50.provenance,
  ];
  return {
    value: { diameterIn, medium, points, profile, ring, hardness50M: h50 },
    unit: 'HRC',
    provenance,
    warnings,
  };
}

/** A Jominy curve from positions in inches (app state) to the 1/16 in positions Fig 6.10 uses. */
export function jominyCurveFromInches(pointsIn: readonly (readonly [number, number])[], carbon: number): JominyCurve {
  return { carbon, points: pointsIn.map(([x, hrc]) => [inchesToSixteenths(x), hrc] as const).sort((a, b) => a[0] - b[0]) };
}

const centreAt = (jominy: JominyCurve, D: number, medium: Medium): { hrc: number | null; h50: number | null } => {
  const v = barHardness(jominy, D, medium).value;
  return { hrc: v?.points.find((p) => p.position === 'centre')?.hardness ?? null, h50: v?.hardness50M.value ?? null };
};

/**
 * Largest diameter (in) whose centre still reaches the 50% martensite hardness, for one medium:
 * where the verdict 'through-hardened' turns into 'not through-hardened' as the diameter grows.
 * Found by scanning the figure's diameter range, then bisection. Null (with a bound) when the verdict does
 * not change inside the range the figure and the Jominy data cover.
 */
export function throughHardenedLimit(jominy: JominyCurve, medium: Medium): Result {
  const fig = FIG[medium];
  const provenance: ProvenanceItem[] = [
    { badge: 'book-figure', source: fig.source, uncertainty: { x: fig.uncertainty.x, y: fig.uncertainty.y, xUnit: fig.x.unit, yUnit: fig.y.unit } },
    { badge: 'computed', formula: FORMULAS.throughHardenedLimit() },
  ];
  const [dMin, dMax] = barDiameterRange(medium);
  const N = 160;
  let prev: { D: number; through: boolean } | null = null;
  let firstDefined: { D: number; through: boolean } | null = null;
  for (let i = 0; i <= N; i++) {
    const D = dMin + ((dMax - dMin) * i) / N;
    const { hrc, h50 } = centreAt(jominy, D, medium);
    if (hrc == null || h50 == null) {
      if (prev) break; // the centre left the Jominy data: stop at the last covered diameter
      continue;
    }
    const through = hrc >= h50;
    firstDefined ??= { D, through };
    if (prev && prev.through && !through) {
      let lo = prev.D;
      let hi = D;
      for (let k = 0; k < 60; k++) {
        const m = 0.5 * (lo + hi);
        const c = centreAt(jominy, m, medium);
        if (c.hrc != null && c.h50 != null && c.hrc >= c.h50) lo = m;
        else hi = m;
      }
      return { value: 0.5 * (lo + hi), unit: 'in', provenance, warnings: [] };
    }
    prev = { D, through };
  }
  if (!firstDefined || !prev)
    return nullResult('in', [warn('NOT_DETERMINED', 'لا يغطي الشكل 6.10 مع قراءات جوميني مركز أي قضيب ضمن المدى المرسوم')], provenance);
  if (!firstDefined.through)
    return nullResult('in', [warn('NOT_DETERMINED', `مركز أصغر قضيب يغطيه الحساب، وقطره ${fmt(firstDefined.D, 2)} in، لا يبلغ صلادة نصف المارتنسايت`)], provenance, { upper: firstDefined.D });
  return nullResult('in', [info('NOT_DETERMINED', `المركز يبلغ صلادة نصف المارتنسايت حتى أكبر قطر يغطيه الحساب، وهو ${fmt(prev.D, 2)} in`)], provenance, { lower: prev.D });
}
