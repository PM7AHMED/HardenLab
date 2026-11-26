/**
 * The composition 'receipt' (book Section 6.3.3, p.117-118 and 121-122): base DI x each multiplying factor = DI,
 * one line per step with its value, its running product, its sources and the audit entries it uses.
 * Then the critical diameter Dc for a chosen H (Figure 6.6) and the expected J50 (Figure 6.8 read backwards).
 * The total is the value idealDiameter() returns; nothing here recomputes the science.
 */
import { dcFromDI } from './grossmann';
import { jominyFromDI } from './jominy';
import { idealDiameter, type AlloyElement, type Composition, type IdealDiameterResult, type UnfactoredElement } from './composition';
import { info, nullResult, type EngineWarning, type ProvenanceItem, type Result } from './result';

export interface ReceiptLine {
  key: 'base' | AlloyElement;
  /** wt% of the element (carbon for the base line); null for an element marked present without an amount */
  wt: number | null;
  /** the line's value: base DI (in) or the multiplying factor */
  value: number | null;
  /** product of this line and every line above it; null once a line has no value */
  running: number | null;
  provenance: ProvenanceItem[];
  warnings: EngineWarning[];
  auditIds: string[];
  /** the input lies outside what the book's tables and figures cover */
  outOfRange: boolean;
  /** B, Co or V: the book gives words only, no factor */
  noFactor: boolean;
}

export interface CompositionReceipt {
  lines: ReceiptLine[];
  /** exactly what idealDiameter() returned */
  total: IdealDiameterResult;
  /** Dc for the chosen H; a bound when only a partial product with a direction is known */
  dc: Result;
  /** expected J50 (1/16 in) from Figure 6.8; a bound in the same way */
  j50: Result;
}

export interface ReceiptInput {
  composition: Composition;
  grainSize: number;
  /** B, Co, V marked present (toggles) */
  present?: readonly UnfactoredElement[];
  /** severity of quench H (Table 6.1), or null when none is chosen */
  H: number | null;
}

/**
 * A downstream value (Dc or J50) through a monotone increasing chart, from DI or from a partial product.
 * With a lower bound on DI the result is a lower bound, with an upper bound an upper bound.
 */
function downstream(total: IdealDiameterResult, read: (DI: number) => Result, unit: string): Result {
  if (total.value != null) return read(total.value);
  const p = total.partial;
  if (!p) return nullResult(unit, []);
  if (p.direction == null)
    return nullResult(unit, [info('NOT_DETERMINED', 'لا يُعرف اتجاه أثر العنصر الذي لا معامل له، فلا تُعطى قيمة ولا حدّ')]);
  const r = read(p.value);
  const side = p.direction;
  const bound = r.value != null ? r.value : side === 'lower' ? r.bound?.lower : r.bound?.upper;
  if (bound === undefined) return nullResult(unit, r.warnings, r.provenance);
  return { value: null, unit, provenance: r.provenance, warnings: r.warnings, bound: side === 'lower' ? { lower: bound } : { upper: bound } };
}

export function compositionReceipt({ composition, grainSize, present = [], H }: ReceiptInput): CompositionReceipt {
  const total = idealDiameter(composition, grainSize, present);
  let running: number | null = 1;
  const lines: ReceiptLine[] = total.steps.map((s) => {
    const v = s.result.value;
    running = running != null && v != null ? running * v : null;
    const key = s.key;
    const noFactor = key === 'B' || key === 'Co' || key === 'V';
    const wt = key === 'base' ? composition.C : noFactor ? (composition[key] !== undefined && composition[key]! > 0 ? composition[key]! : null) : composition[key] ?? null;
    return {
      key,
      wt,
      value: v,
      running,
      provenance: s.result.provenance,
      warnings: s.result.warnings,
      auditIds: s.auditIds,
      outOfRange: s.result.warnings.some((w) => w.code === 'OUT_OF_BOOK_RANGE' || w.code === 'HIGH_CARBON'),
      noFactor,
    };
  });
  const dc = H == null ? nullResult('in', []) : downstream(total, (DI) => dcFromDI(DI, H), 'in');
  const j50 = downstream(total, jominyFromDI, '1/16 in');
  return { lines, total, dc, j50 };
}

