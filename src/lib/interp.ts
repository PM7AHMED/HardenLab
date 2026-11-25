/** Interpolation helpers for printed tables and digitized curves (pure, no React). */
export type Point = readonly [number, number];

function byX(points: readonly Point[]): Point[] {
  return [...points].sort((a, b) => a[0] - b[0]);
}

/** Linear interpolation of y at x on a curve; null outside the drawn range. */
export function interpolateY(points: readonly Point[], x: number): number | null {
  const p = byX(points);
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0] = p[i]!;
    const [x1, y1] = p[i + 1]!;
    if (x >= x0 && x <= x1) return x1 === x0 ? y0 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return null;
}

/** x where the curve first reaches y (walking in increasing x); null if never. */
export function interpolateX(points: readonly Point[], y: number): number | null {
  const p = byX(points);
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0] = p[i]!;
    const [x1, y1] = p[i + 1]!;
    if ((y - y0) * (y - y1) <= 0) return y1 === y0 ? x0 : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  }
  return null;
}

/** Largest step against the stated trend (0 when the curve is monotonic). */
export function maxTrendViolation(points: readonly Point[], trend: 'increasing' | 'decreasing'): number {
  const p = byX(points);
  const s = trend === 'increasing' ? 1 : -1;
  let worst = 0;
  for (let i = 0; i < p.length - 1; i++) worst = Math.max(worst, s * (p[i]![1] - p[i + 1]![1]));
  return worst;
}

/** Linear interpolation in a column of a printed table; null outside or across an empty cell. */
export function interpolateTable(xs: readonly number[], ys: readonly (number | null)[], x: number): number | null {
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i]!;
    const x1 = xs[i + 1]!;
    if (x >= x0 - 1e-12 && x <= x1 + 1e-12) {
      const y0 = ys[i];
      const y1 = ys[i + 1];
      if (y0 == null || y1 == null) return null;
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Phase 2: lookups that never extrapolate and report what they used   */
/* ------------------------------------------------------------------ */

/** A lookup on a drawn curve or printed table. `value` is null outside the drawn range (never extrapolated). */
export interface Lookup {
  value: number | null;
  /** set only when value is null: the curve is monotone, so the value is still bounded by the curve's end */
  lower?: number;
  upper?: number;
  /** true when x lies outside the drawn/printed range */
  outOfRange: boolean;
}

const inRange = (v: number, a: number, b: number) => v >= Math.min(a, b) - 1e-12 && v <= Math.max(a, b) + 1e-12;

/**
 * Monotone envelope of a curve: drops every point that a later point (larger x) contradicts, so the
 * curve becomes strictly monotone and an inverse lookup has exactly one answer. The later branch is
 * kept (for Fig 6.10: the larger Jominy position, i.e. the slower cooling, which is the cautious reading).
 */
export function monotoneEnvelope(points: readonly Point[], trend: 'increasing' | 'decreasing'): { points: Point[]; removed: Point[] } {
  const p = byX(points);
  const kept: Point[] = [];
  const removed: Point[] = [];
  let edge = trend === 'increasing' ? Infinity : -Infinity;
  for (let i = p.length - 1; i >= 0; i--) {
    const pt = p[i]!;
    const ok = trend === 'increasing' ? pt[1] < edge : pt[1] > edge;
    if (ok) {
      kept.push(pt);
      edge = pt[1];
    } else removed.push(pt);
  }
  return { points: kept.reverse(), removed: removed.reverse() };
}

/**
 * y at x on a drawn curve. Outside the drawn x range: null; if `trend` is given (curve monotone),
 * the result also carries the bound the curve's end implies.
 */
export function lookupY(points: readonly Point[], x: number, trend?: 'increasing' | 'decreasing'): Lookup {
  const p = byX(points);
  const first = p[0];
  const last = p[p.length - 1];
  if (!first || !last || !Number.isFinite(x)) return { value: null, outOfRange: true };
  if (x < first[0] - 1e-12 || x > last[0] + 1e-12) {
    if (!trend) return { value: null, outOfRange: true };
    const beyondRight = x > last[0];
    const end = beyondRight ? last[1] : first[1];
    const larger = (trend === 'increasing') === beyondRight;
    return larger ? { value: null, lower: end, outOfRange: true } : { value: null, upper: end, outOfRange: true };
  }
  return { value: interpolateY(p, Math.min(Math.max(x, first[0]), last[0])), outOfRange: false };
}

/**
 * x at which a monotone curve takes the value y (inverse lookup). The curve is first reduced to its
 * monotone envelope, so there is never more than one answer.
 */
export function lookupX(points: readonly Point[], y: number, trend: 'increasing' | 'decreasing'): Lookup & { envelopeRemoved: Point[] } {
  const env = monotoneEnvelope(points, trend);
  const p = env.points;
  const first = p[0];
  const last = p[p.length - 1];
  if (!first || !last || !Number.isFinite(y)) return { value: null, outOfRange: true, envelopeRemoved: env.removed };
  if (!inRange(y, first[1], last[1])) {
    // increasing: y above the curve's top -> x beyond its right end; decreasing: the opposite
    const aboveTop = y > Math.max(first[1], last[1]);
    const right = (trend === 'increasing') === aboveTop;
    return right
      ? { value: null, lower: last[0], outOfRange: true, envelopeRemoved: env.removed }
      : { value: null, upper: first[0], outOfRange: true, envelopeRemoved: env.removed };
  }
  const swapped = p.map(([a, b]) => [b, a] as const);
  return { value: interpolateY(swapped, y), outOfRange: false, envelopeRemoved: env.removed };
}

/** Linear interpolation in a printed table column; reports the rows used. Null outside the table or across an empty cell. */
export function lookupTable(xs: readonly number[], ys: readonly (number | null)[], x: number): Lookup & { rows: number[] } {
  for (let i = 0; i < xs.length; i++) {
    if (Math.abs(xs[i]! - x) <= 1e-9) {
      const v = ys[i];
      return v == null ? { value: null, outOfRange: true, rows: [i] } : { value: v, outOfRange: false, rows: [i] };
    }
  }
  for (let i = 0; i < xs.length - 1; i++) {
    if (x > xs[i]! && x < xs[i + 1]!) {
      const y0 = ys[i];
      const y1 = ys[i + 1];
      if (y0 == null || y1 == null) return { value: null, outOfRange: true, rows: [i, i + 1] };
      return { value: y0 + ((y1 - y0) * (x - xs[i]!)) / (xs[i + 1]! - xs[i]!), outOfRange: false, rows: [i, i + 1] };
    }
  }
  return { value: null, outOfRange: true, rows: [] };
}

export interface FamilyCurve {
  param: number;
  points: readonly Point[];
}

export interface FamilyLookup extends Lookup {
  /** the curves used (one when the parameter equals a drawn curve) */
  used: number[];
  /** weight of the upper curve in the chosen interpolation space */
  t: number;
  envelopeRemoved: Point[];
}

/**
 * Interpolation between the curves of a family at a parameter between two drawn curves
 * (Fig 6.6: log10 H; Fig 6.11: the grain-size number). `inverse` looks up x at a given y.
 * `paramEffect` says how the looked-up value moves as the parameter grows (used only to state a bound
 * when a curve's drawn range does not reach the input).
 */
export function lookupFamily(
  curves: readonly FamilyCurve[],
  param: number,
  at: number,
  opts: { space: 'log10' | 'linear'; inverse: boolean; trend: 'increasing' | 'decreasing'; paramEffect: 'increasing' | 'decreasing' },
): FamilyLookup {
  const sorted = [...curves].sort((a, b) => a.param - b.param);
  const tf = (p: number) => (opts.space === 'log10' ? Math.log10(p) : p);
  const lo = [...sorted].reverse().find((c) => c.param <= param + 1e-12);
  const hi = sorted.find((c) => c.param >= param - 1e-12);
  if (!lo || !hi || !Number.isFinite(param)) return { value: null, outOfRange: true, used: [], t: 0, envelopeRemoved: [] };
  const one = (c: FamilyCurve) => (opts.inverse ? lookupX(c.points, at, opts.trend) : { ...lookupY(c.points, at, opts.trend), envelopeRemoved: [] as Point[] });
  const a = one(lo);
  if (lo === hi) return { ...a, used: [lo.param], t: 0 };
  const b = one(hi);
  const t = (tf(param) - tf(lo.param)) / (tf(hi.param) - tf(lo.param));
  const removed = [...a.envelopeRemoved, ...b.envelopeRemoved];
  if (a.value != null && b.value != null) return { value: a.value + t * (b.value - a.value), outOfRange: false, used: [lo.param, hi.param], t, envelopeRemoved: removed };
  // value(param) lies between value(lo) and value(hi): keep whatever bound the drawn parts give
  const [below, above] = opts.paramEffect === 'increasing' ? [a, b] : [b, a];
  const lower = below.value ?? below.lower;
  const upper = above.value ?? above.upper;
  return {
    value: null,
    outOfRange: true,
    used: [lo.param, hi.param],
    t,
    envelopeRemoved: removed,
    ...(lower !== undefined ? { lower } : {}),
    ...(upper !== undefined ? { upper } : {}),
  };
}
