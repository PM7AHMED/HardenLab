/**
 * Grossmann's critical diameters (book Section 6.3.1, Figure 6.6 and Table 6.1, p.112-113).
 *  - dcFromDI / diFromDc read Figure 6.6, interpolating between the drawn H curves in log10 H.
 *  - H = infinity always uses DI = Dc, the definition stated with the figure (p.113), never the drawn
 *    line, which leaves DI = Dc below Dc = 1.5 in (audit fig66-hinf-line).
 *  - A heat-conduction model of the ideal-quench idea is shown next to the chart value as a cross-check.
 */
import { audit } from '../data/audit';
import { bookFacts } from '../data/book/bookFacts';
import { fig6_6 } from '../data/book/fig6_6';
import { table6_1 } from '../data/book/table6_1';
import { lookupFamily } from './interp';
import { ar } from './arabicText';
import { FORMULAS } from './formulas';
import { fmt, info, infoIsolated, nullResult, warn, type EngineWarning, type ProvenanceItem, type Result } from './result';

export const H_MIN = 0.1;
export const H_MAX = 5;

const idealFact = bookFacts.find((f) => f.id === 'ideal-quench-DI-equals-Dc')!;
const hinfAudit = audit.find((a) => a.id === 'fig66-hinf-line')!;

const figProv: ProvenanceItem = {
  badge: 'book-figure',
  source: fig6_6.source,
  uncertainty: { x: fig6_6.uncertainty.x, y: fig6_6.uncertainty.y, xUnit: fig6_6.x.unit, yUnit: fig6_6.y.unit },
};

/** drawn curves with a finite H (0.1 ... 5) */
const finiteCurves = fig6_6.curves.filter((c) => Number.isFinite(c.param as number)).map((c) => ({ param: c.param as number, points: c.points }));

/** H values printed in Table 6.1 */
export const tableHValues = table6_1.rows.map((r) => r.H);

export function validH(H: number): EngineWarning | null {
  if (H === Infinity) return null;
  if (!Number.isFinite(H) || H < H_MIN || H > H_MAX)
    return warn('OUT_OF_BOOK_RANGE', `شدة التبريد H = ${fmt(H, 3)} خارج المدى المرسوم في الشكل 6.6 أي من ${H_MIN} إلى ${H_MAX} إضافة إلى H = ∞`, {
      source: fig6_6.source,
    });
  return null;
}

/* ------------------------------------------------------------------ */
/* heat-conduction cross-check (label 'computed')                     */
/* ------------------------------------------------------------------ */

/** Bessel function of the first kind J_n(x) (n = 0, 1): trapezoid rule on the periodic integral (exponentially convergent). */
export function besselJ(n: 0 | 1, x: number): number {
  const N = 2 * Math.ceil(Math.abs(x)) + 64;
  let s = 0;
  for (let k = 0; k < N; k++) {
    const t = (2 * Math.PI * k) / N;
    s += Math.cos(n * t - x * Math.sin(t));
  }
  return s / N;
}

function bisect(f: (x: number) => number, a: number, b: number, iterations = 80): number {
  let fa = f(a);
  for (let i = 0; i < iterations; i++) {
    const m = 0.5 * (a + b);
    const fm = f(m);
    if (fm === 0) return m;
    if (Math.sign(fm) === Math.sign(fa)) {
      a = m;
      fa = fm;
    } else b = m;
  }
  return 0.5 * (a + b);
}

export const MODEL_TERMS = 40;

let zeroCache: { j0: number[]; j1: number[] } | null = null;

/** First MODEL_TERMS + 1 positive zeros of J0 and J1 (computed once). */
function besselZeros(): { j0: number[]; j1: number[] } {
  if (zeroCache) return zeroCache;
  const find = (n: 0 | 1) => {
    const out: number[] = [];
    let a = 0.1;
    let fa = besselJ(n, a);
    while (out.length < MODEL_TERMS + 1) {
      const b = a + 0.1;
      const fb = besselJ(n, b);
      if (Math.sign(fa) !== Math.sign(fb)) out.push(bisect((x) => besselJ(n, x), a, b, 55));
      a = b;
      fa = fb;
    }
    return out;
  };
  zeroCache = { j0: find(0), j1: find(1) };
  return zeroCache;
}

/** Newton steps kept inside a sign-changing bracket (falls back to bisection). */
function safeNewton(f: (x: number) => [number, number], a: number, b: number): number {
  let [fa] = f(a);
  let x = 0.5 * (a + b);
  for (let i = 0; i < 100; i++) {
    const [fx, dfx] = f(x);
    if (fx === 0) return x;
    if (Math.sign(fx) === Math.sign(fa)) {
      a = x;
      fa = fx;
    } else b = x;
    let next = x - fx / dfx;
    if (!(next > a && next < b)) next = 0.5 * (a + b);
    if (Math.abs(next - x) < 1e-13 * Math.max(1, Math.abs(x))) return next;
    x = next;
  }
  return x;
}

const eigenCache = new Map<number, number[]>();

/**
 * First `n` positive roots of lambda J1(lambda) = Bi J0(lambda) (Bi = infinity: zeros of J0).
 * Root k lies between the (k-1)-th zero of J1 (0 for k = 1) and the k-th zero of J0.
 */
export function eigenvalues(Bi: number, n = MODEL_TERMS): number[] {
  const { j0, j1 } = besselZeros();
  if (n > j0.length) throw new Error('eigenvalues: too many terms requested');
  if (Bi === Infinity) return j0.slice(0, n);
  const hit = eigenCache.get(Bi);
  if (hit && hit.length >= n) return hit.slice(0, n);
  const g = (l: number): [number, number] => {
    const J0 = besselJ(0, l);
    const J1 = besselJ(1, l);
    // d/dl (l J1) = l J0 ; d/dl J0 = -J1
    return [l * J1 - Bi * J0, l * J0 + Bi * J1];
  };
  const roots: number[] = [];
  for (let k = 0; k < n; k++) roots.push(safeNewton(g, k === 0 ? 1e-12 : j1[k - 1]!, j0[k]!));
  eigenCache.set(Bi, roots);
  return roots;
}

/** Dimensionless centre temperature (T - Tq)/(T0 - Tq) of an infinite cylinder at Fourier number Fo. */
export function centreTheta(Bi: number, Fo: number, terms = MODEL_TERMS): number {
  return eigenvalues(Bi, terms).reduce((s, l) => {
    const j0 = besselJ(0, l);
    const j1 = besselJ(1, l);
    const C = (2 / l) * (j1 / (j0 * j0 + j1 * j1));
    return s + C * Math.exp(-l * l * Fo);
  }, 0);
}

const foCache = new Map<number, number>();

/** Fourier number at which the centre reaches half of (T0 - Tquench). */
export function foHalf(Bi: number): number {
  const hit = foCache.get(Bi);
  if (hit !== undefined) return hit;
  const lambdas = eigenvalues(Bi, MODEL_TERMS);
  const coeffs = lambdas.map((l) => {
    const j0 = besselJ(0, l);
    const j1 = besselJ(1, l);
    return (2 / l) * (j1 / (j0 * j0 + j1 * j1));
  });
  const theta = (Fo: number) => coeffs.reduce((s, C, i) => s + C * Math.exp(-lambdas[i]! * lambdas[i]! * Fo), 0) - 0.5;
  // the series is accurate once lambda_max^2 Fo >> 1
  const lo = 30 / lambdas[lambdas.length - 1]! ** 2;
  let hi = 1;
  while (theta(hi) > 0) hi *= 2;
  const v = bisect(theta, lo, hi, 100);
  foCache.set(Bi, v);
  return v;
}

/** Model DI from Dc (in) and H (1/in). */
export function diFromDcModel(Dc: number, H: number): number | null {
  if (!(Dc > 0) || !(H > 0)) return null;
  if (H === Infinity) return Dc;
  return Dc * Math.sqrt(foHalf(H * Dc) / foHalf(Infinity));
}

/** Model Dc from DI (inverse of diFromDcModel, which increases with Dc). */
export function dcFromDIModel(DI: number, H: number): number | null {
  if (!(DI > 0) || !(H > 0)) return null;
  if (H === Infinity) return DI;
  // DI_model(Dc) = Dc x ratio(H Dc) with ratio >= 1 and slowly varying: fixed-point iteration, then a bracket check
  const f0 = foHalf(Infinity);
  let dc = DI;
  for (let i = 0; i < 60; i++) {
    const next = DI / Math.sqrt(foHalf(H * dc) / f0);
    if (Math.abs(next - dc) < 1e-12 * DI) return next;
    dc = next;
  }
  return bisect((d) => diFromDcModel(d, H)! - DI, 1e-6 * DI, DI, 60);
}

/* ------------------------------------------------------------------ */
/* chart lookups                                                      */
/* ------------------------------------------------------------------ */

export interface CrossCheck {
  /** model value of the same quantity */
  model: number | null;
  /** model - chart (information, not an error) */
  difference: number | null;
  provenance: ProvenanceItem;
}

export interface GrossmannResult extends Result {
  H: number;
  crossCheck: CrossCheck;
  /** the drawn H curves used (one when H is a drawn curve; none for H = infinity) */
  curvesUsed: number[];
}

const crossCheck = (chart: number | null, model: number | null): CrossCheck => ({
  model,
  difference: chart != null && model != null ? model - chart : null,
  provenance: { badge: 'computed', formula: FORMULAS.grossmannModel(), noteAr: ar('نموذج توصيل حراري للمقارنة فقط') },
});

function byDefinition(value: number): Pick<GrossmannResult, 'provenance' | 'warnings'> {
  return {
    provenance: [{ badge: 'book-table', source: idealFact.source, noteAr: ar('تعريف: DI = Dc عند H = ∞') }],
    warnings: [
      infoIsolated('BY_DEFINITION', idealFact.textAr, { source: idealFact.source }),
      info('BY_DEFINITION', `عند H = ∞ تُستعمل المساواة DI = Dc = ${fmt(value, 3)} in من التعريف لا الخط المرسوم الذي يبتعد عنها تحت 1.5 in`, {
        auditId: hinfAudit.id,
        source: hinfAudit.source,
      }),
    ],
  };
}

function chartLookup(H: number, at: number, inverse: boolean): GrossmannResult | Result {
  const L = lookupFamily(finiteCurves, H, at, {
    space: 'log10',
    inverse,
    trend: 'increasing',
    paramEffect: inverse ? 'decreasing' : 'increasing',
  });
  // the figure badge says which drawn curves the value comes from (H between two curves is never drawn)
  const curveNote =
    L.used.length === 2
      ? ar(`المنحنى H = ${fmt(H, 3)} غير مرسوم في الشكل 6.6، فالقيمة مستكملة بين المنحنى H = ${fmt(L.used[0]!, 3)} والمنحنى H = ${fmt(L.used[1]!, 3)}`)
      : L.used.length === 1
        ? ar(`مقروءة على المنحنى المرسوم H = ${fmt(L.used[0]!, 3)} في الشكل 6.6`)
        : undefined;
  const prov: ProvenanceItem[] = [curveNote ? { ...figProv, noteAr: curveNote } : figProv];
  if (L.used.length === 2) prov.unshift({ badge: 'computed', formula: FORMULAS.fig66LogH(L.used) });
  const warnings: EngineWarning[] = [];
  if (L.value == null)
    warnings.push(
      warn('OUT_OF_BOOK_RANGE', `القيمة ${fmt(at, 3)} in خارج ما رُسم من منحنيات الشكل 6.6 عند H = ${fmt(H, 3)}`, { source: fig6_6.source }),
    );
  return {
    value: L.value,
    unit: 'in',
    provenance: prov,
    warnings,
    ...(L.value == null && (L.lower !== undefined || L.upper !== undefined)
      ? { bound: { ...(L.lower !== undefined ? { lower: L.lower } : {}), ...(L.upper !== undefined ? { upper: L.upper } : {}) } }
      : {}),
    curvesUsed: L.used,
  } as GrossmannResult;
}

/** Critical diameter Dc (in) of a bar quenched with severity H, for an ideal critical diameter DI (in). */
export function dcFromDI(DI: number, H: number): GrossmannResult {
  const bad = validH(H);
  if (bad || !(DI > 0))
    return { ...nullResult('in', [bad ?? warn('INVALID_INPUT', 'قيمة DI غير صالحة')]), H, crossCheck: crossCheck(null, null), curvesUsed: [] };
  if (H === Infinity) return { value: DI, unit: 'in', ...byDefinition(DI), H, crossCheck: crossCheck(DI, DI), curvesUsed: [] };
  const r = chartLookup(H, DI, false) as GrossmannResult;
  return { ...r, H, crossCheck: crossCheck(r.value, dcFromDIModel(DI, H)) };
}

/** Ideal critical diameter DI (in) from the critical diameter Dc (in) in a medium of severity H. */
export function diFromDc(Dc: number, H: number): GrossmannResult {
  const bad = validH(H);
  if (bad || !(Dc > 0))
    return { ...nullResult('in', [bad ?? warn('INVALID_INPUT', 'قيمة Dc غير صالحة')]), H, crossCheck: crossCheck(null, null), curvesUsed: [] };
  if (H === Infinity) return { value: Dc, unit: 'in', ...byDefinition(Dc), H, crossCheck: crossCheck(Dc, Dc), curvesUsed: [] };
  const r = chartLookup(H, Dc, true) as GrossmannResult;
  return { ...r, H, crossCheck: crossCheck(r.value, diFromDcModel(Dc, H)) };
}
