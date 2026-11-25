/** Compare printed table cells with a digitized curve (pure). */
import { interpolateY, type Point } from './interp';

export interface CellComparison {
  x: number;
  table: number;
  curve: number;
  /** (curve - table) / table */
  relative: number;
}

/** Compare each non-empty cell whose x lies inside the drawn range of the curve. */
export function compareTableToCurve(xs: readonly number[], ys: readonly (number | null)[], curve: readonly Point[]): CellComparison[] {
  const out: CellComparison[] = [];
  xs.forEach((x, i) => {
    const t = ys[i];
    if (t == null) return;
    const c = interpolateY(curve, x);
    if (c == null) return;
    out.push({ x, table: t, curve: c, relative: (c - t) / t });
  });
  return out;
}

export function largestDisagreement<T extends { relative: number }>(rows: readonly T[]): T | undefined {
  return rows.reduce<T | undefined>((w, r) => (w === undefined || Math.abs(r.relative) > Math.abs(w.relative) ? r : w), undefined);
}
