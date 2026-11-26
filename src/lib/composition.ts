/**
 * Composition -> ideal critical diameter DI (book Section 6.3.3, p.117-118 and 121-122).
 * DI = base DI (carbon, grain size) x product of the multiplying factors of the alloying elements.
 * Pure TypeScript; values come only from Table 6.3, Figures 6.11-6.12 and the book's text.
 */
import { audit } from '../data/audit';
import { bookFacts } from '../data/book/bookFacts';
import { fig6_11 } from '../data/book/fig6_11';
import { fig6_12 } from '../data/book/fig6_12';
import { table6_3, type Element } from '../data/book/table6_3';
import type { DigitizedFigure } from '../data/types';
import { lookupFamily, lookupTable, lookupY } from './interp';
import { ar } from './arabicText';
import { FORMULAS } from './formulas';
import {
  fmt,
  info,
  infoIsolated,
  mergeProvenance,
  mergeWarnings,
  nullResult,
  warn,
  type EngineWarning,
  type ProvenanceItem,
  type Result,
} from './result';

export type TableElement = Element; // Mn, Si, Ni, Cr, Mo
export type UnityElement = 'S' | 'P';
export type UnfactoredElement = 'B' | 'Co' | 'V';
export type AlloyElement = TableElement | UnityElement | UnfactoredElement;

export interface Composition {
  C: number;
  Mn?: number;
  Si?: number;
  Ni?: number;
  Cr?: number;
  Mo?: number;
  S?: number;
  P?: number;
  B?: number;
  Co?: number;
  V?: number;
}

export const ALLOY_ELEMENTS: readonly AlloyElement[] = ['Mn', 'Si', 'Ni', 'Cr', 'Mo', 'S', 'P', 'B', 'Co', 'V'];

const fact = (id: string) => {
  const f = bookFacts.find((x) => x.id === id);
  if (!f) throw new Error(`book fact ${id} missing`);
  return f;
};

const figureProv = (f: DigitizedFigure, noteAr?: string): ProvenanceItem => ({
  badge: 'book-figure',
  source: f.source,
  uncertainty: { x: f.uncertainty.x, y: f.uncertainty.y, xUnit: f.x.unit, yUnit: f.y.unit },
  ...(noteAr ? { noteAr: ar(noteAr) } : {}),
});
const tableProv: ProvenanceItem = { badge: 'book-table', source: table6_3.source };

const TABLE_ROW_KEYS = table6_3.percent.map((p) => p.toFixed(2));

/** audit entries that concern the given Table 6.3 cells */
function auditFlags(column: string, rows: readonly number[]): EngineWarning[] {
  const out: EngineWarning[] = [];
  for (const r of rows) {
    const rowKey = TABLE_ROW_KEYS[r];
    const e = audit.find((a) => a.cell && a.cell.column === column && a.cell.row === rowKey);
    if (e)
      out.push(
        warn('AUDITED_VALUE', `استُعملت خلية مدققة من الجدول 6.3 (العمود ${column}، الصف ${rowKey}): القيمة المطبوعة ${String(e.printed)} مع أن المتوقع ${String(e.expected)}`, {
          auditId: e.id,
          source: e.source,
          level: e.severity === 'major' ? 'warning' : 'info',
        }),
      );
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* base DI                                                            */
/* ------------------------------------------------------------------ */

const TABLE_C_MIN = 0.05;
const TABLE_C_MAX = 0.9;

/** base DI from one Table 6.3 grain-size column (exact cell or linear in C) */
function tableBase(gs: 6 | 7 | 8, C: number) {
  const L = lookupTable(table6_3.percent, table6_3.baseDI[gs], C);
  return { value: L.value, rows: L.rows, warnings: auditFlags(`GS${gs}`, L.rows) };
}

/**
 * Base ideal diameter (in) for plain carbon steel.
 * Grain size 6-8 and C 0.05-0.90: Table 6.3 (linear in C; linear in the grain-size number between columns).
 * Grain size 4 to below 6: Figure 6.11 (linear in the grain-size number between drawn curves).
 */
export function baseDI(C: number, grainSize: number): Result & { method: 'table' | 'figure' | null } {
  const unit = 'in';
  if (!Number.isFinite(C) || C < 0 || !Number.isFinite(grainSize))
    return { ...nullResult(unit, [warn('INVALID_INPUT', 'نسبة الكربون أو حجم الحبيبة غير صالحة')]), method: null };
  if (C > TABLE_C_MAX) {
    const f = fact('hardenability-falls-above-0.8C');
    return {
      ...nullResult(unit, [
        warn('HIGH_CARBON', `الجدول 6.3 ينتهي عند ${fmt(TABLE_C_MAX, 2)}% C فلا قيمة لما فوقه`, { source: table6_3.source }),
        infoIsolated('HIGH_CARBON', f.textAr, { source: f.source }),
      ]),
      method: null,
    };
  }
  if (grainSize < 4 || grainSize > 8)
    return {
      ...nullResult(unit, [warn('OUT_OF_BOOK_RANGE', `حجم الحبيبة ${fmt(grainSize, 2)} خارج ما يغطيه الكتاب، أي أحجام ASTM من 4 إلى 8`)]),
      method: null,
    };

  if (grainSize >= 6) {
    if (C < TABLE_C_MIN)
      return {
        ...nullResult(unit, [warn('OUT_OF_BOOK_RANGE', `الجدول 6.3 يبدأ عند ${fmt(TABLE_C_MIN, 2)}% C فلا قيمة لما دونه`, { source: table6_3.source })]),
        method: null,
      };
    const lo = Math.floor(grainSize) as 6 | 7 | 8;
    const hi = Math.ceil(grainSize) as 6 | 7 | 8;
    const a = tableBase(lo, C);
    const b = lo === hi ? a : tableBase(hi, C);
    if (a.value == null || b.value == null)
      return { ...nullResult(unit, [warn('OUT_OF_BOOK_RANGE', 'لا توجد قيمة في الجدول 6.3 لهذه النسبة من الكربون')]), method: null };
    const t = lo === hi ? 0 : grainSize - lo;
    const value = a.value + t * (b.value - a.value);
    const exactCell = lo === hi && a.rows.length === 1;
    const prov: ProvenanceItem[] = exactCell
      ? [tableProv]
      : [
          {
            badge: 'computed',
            formula:
              lo === hi
                ? FORMULAS.baseDIRows(a.rows.map((r) => TABLE_ROW_KEYS[r]!), lo)
                : FORMULAS.baseDIColumns(lo, hi, t),
          },
          tableProv,
        ];
    return { value, unit, provenance: prov, warnings: mergeWarnings(a.warnings, b.warnings), method: 'table' };
  }

  // grain size 4 to < 6: Figure 6.11
  const curves = fig6_11.curves.map((c) => ({ param: Number(c.param), points: c.points }));
  const L = lookupFamily(curves, grainSize, C, { space: 'linear', inverse: false, trend: 'increasing', paramEffect: 'decreasing' });
  const prov: ProvenanceItem[] = [figureProv(fig6_11)];
  if (L.used.length === 2)
    prov.unshift({ badge: 'computed', formula: FORMULAS.baseDIFigure(L.used) });
  if (L.value == null) {
    const ranges = L.used
      .map((gs) => {
        const pts = curves.find((c) => c.param === gs)!.points;
        return `${gs}: ${fmt(pts[0]![0], 2)}–${fmt(pts[pts.length - 1]![0], 2)}% C`;
      })
      .join('، ');
    return {
      ...nullResult(unit, [warn('OUT_OF_BOOK_RANGE', `نسبة الكربون خارج مدى المنحنيات المرسومة في الشكل 6.11 (حجم الحبيبة ${ranges})`, { source: fig6_11.source })], prov),
      method: null,
    };
  }
  return { value: L.value, unit, provenance: prov, warnings: [], method: 'figure' };
}

/* ------------------------------------------------------------------ */
/* multiplying factors                                                */
/* ------------------------------------------------------------------ */

/** last wt% of each Table 6.3 element column that holds a value */
export function tableEnd(el: TableElement): number {
  const ys = table6_3.factors[el];
  let last = 0;
  ys.forEach((v, i) => {
    if (v != null) last = table6_3.percent[i]!;
  });
  return last;
}

/** the drawn maximum (wt%) of an element line in Figure 6.12 */
export function figureEnd(el: TableElement): number {
  const pts = fig6_12.curves.find((c) => c.key === el)!.points;
  return Math.max(...pts.map((p) => p[0]));
}

const figCurve = (el: TableElement) => fig6_12.curves.find((c) => c.key === el)!.points;

export interface FactorResult extends Result {
  element: AlloyElement;
  /** wt% of the element; null for B, Co or V marked present without an amount */
  wt: number | null;
  method: 'table' | 'anchored-figure' | 'zero' | 'below-table' | 'unity' | null;
  /** raw Figure 6.12 reading, shown beside the anchored value */
  figureRaw?: number;
  /** the anchoring ratio used: F_table(x_end) / F_fig(x_end) */
  anchor?: { xEnd: number; tableAtEnd: number; figureAtEnd: number };
  auditIds: string[];
}

const FACT_FOR_UNFACTORED: Record<UnfactoredElement, string> = {
  B: 'boron-effect',
  Co: 'cobalt-lowers-hardenability',
  V: 'vanadium-effect',
};

/** B, Co, V: the book gives no multiplying factor (only its words), whatever the amount. */
export function unfactoredFactor(element: UnfactoredElement, wt: number | null = null): FactorResult {
  const f = fact(FACT_FOR_UNFACTORED[element]);
  return {
    ...nullResult('-', [
      warn('NO_BOOK_FACTOR', `لا يعطي الكتاب معامل ضرب للعنصر ${element}، فلا يُحسب أثره في القطر الحرج المثالي`, { source: f.source }),
      infoIsolated('NO_BOOK_FACTOR', f.textAr, { source: f.source }),
    ]),
    element,
    wt,
    auditIds: [],
    method: null,
  };
}

/** Multiplying factor of one alloying element at a content in wt%. */
export function factor(element: AlloyElement, wt: number): FactorResult {
  const unit = '-';
  const base = { element, wt, auditIds: [] as string[] };
  if (!Number.isFinite(wt) || wt < 0)
    return { ...nullResult(unit, [warn('INVALID_INPUT', `نسبة العنصر ${element} غير صالحة`)]), ...base, method: null };

  if (element === 'S' || element === 'P') {
    const f = fact('S-P-factors-unity');
    return { value: 1, unit, provenance: [{ badge: f.provenance, source: f.source }], warnings: [infoIsolated('BY_DEFINITION', f.textAr, { source: f.source })], ...base, method: 'unity' };
  }
  if (element === 'B' || element === 'Co' || element === 'V') return unfactoredFactor(element, wt);

  const el = element;
  const xs = table6_3.percent;
  const ys = table6_3.factors[el];
  const xFirst = xs[0]!;
  const xEnd = tableEnd(el);

  if (wt === 0)
    return {
      value: 1,
      unit,
      provenance: [figureProv(fig6_12, 'كل خطوط الشكل 6.12 تبدأ من المعامل 1 عند انعدام العنصر')],
      warnings: [],
      ...base,
      method: 'zero',
    };

  if (wt < xFirst) {
    const f0 = ys[0]!;
    const value = 1 + ((f0 - 1) * wt) / xFirst;
    return {
      value,
      unit,
      provenance: [
        { badge: 'computed', formula: FORMULAS.factorBelowTable(xFirst, f0) },
        figureProv(fig6_12),
        tableProv,
      ],
      warnings: [],
      ...base,
      method: 'below-table',
    };
  }

  if (wt <= xEnd + 1e-12) {
    const L = lookupTable(xs, ys, wt);
    const flags = auditFlags(el, L.rows);
    const exact = L.rows.length === 1;
    return {
      value: L.value,
      unit,
      provenance: exact
        ? [tableProv]
        : [{ badge: 'computed', formula: FORMULAS.factorTableRows(L.rows.map((r) => TABLE_ROW_KEYS[r]!), el) }, tableProv],
      warnings: flags,
      ...base,
      auditIds: flags.map((w) => w.auditId!).filter(Boolean),
      method: 'table',
    };
  }

  const figMax = figureEnd(el);
  if (wt > figMax + 1e-12)
    return {
      ...nullResult(unit, [
        warn(
          'OUT_OF_BOOK_RANGE',
          `نسبة ${el} المطلوبة ${fmt(wt, 2)}% تتجاوز الجدول 6.3 الذي ينتهي عند ${fmt(xEnd, 2)}% كما تتجاوز أقصى ما رُسم في الشكل 6.12 أي ${fmt(Math.max(figMax, 0), 2)}%`,
          { source: fig6_12.source },
        ),
      ]),
      ...base,
      method: null,
    };

  // beyond the table, inside the drawing: anchor the figure to the table's last value
  const curve = figCurve(el);
  const figAtEnd = lookupY(curve, xEnd).value!;
  const raw = lookupY(curve, wt).value!;
  const tableAtEnd = ys[xs.indexOf(xEnd)]!;
  const value = (tableAtEnd * raw) / figAtEnd;
  const warnings: EngineWarning[] = [
    info('BY_DEFINITION', `القيمة محسوبة من الشكل 6.12 بعد ربطه بالجدول 6.3 عند ${fmt(xEnd, 2)}% حتى يبقى المعامل متصلًا؛ قراءة الشكل نفسها ${fmt(raw, 3)}`),
  ];
  const auditIds: string[] = [];
  if (el === 'Cr') {
    const a = audit.find((x) => x.id === 'fig612-cr-vs-table')!;
    auditIds.push(a.id);
    warnings.push(warn('AUDITED_VALUE', 'خط Cr في الشكل 6.12 أقل ميلًا من عمود Cr في الجدول 6.3 (انظر سجل التدقيق)', { auditId: a.id, source: a.source }));
  }
  return {
    value,
    unit,
    provenance: [
      {
        badge: 'computed',
        formula: FORMULAS.factorFigureScaled(xEnd, tableAtEnd, raw, figAtEnd),
        noteAr: ar('محسوب من شكل الكتاب بعد ربطه بالجدول 6.3'),
      },
      figureProv(fig6_12),
      tableProv,
    ],
    warnings,
    ...base,
    auditIds,
    method: 'anchored-figure',
    figureRaw: raw,
    anchor: { xEnd, tableAtEnd, figureAtEnd: figAtEnd },
  };
}

/* ------------------------------------------------------------------ */
/* ideal critical diameter                                            */
/* ------------------------------------------------------------------ */

export interface DIStep {
  key: 'base' | AlloyElement;
  result: Result & { auditIds?: string[]; figureRaw?: number };
  auditIds: string[];
}

/**
 * What the book says about the direction of an element without a factor:
 * B raises hardenability (p.121), so DI >= the partial product; Co lowers it (p.119), so DI <= the partial product;
 * V raises it only when dissolved, and undissolved vanadium carbide keeps the grain fine (p.120): no direction.
 */
export const UNFACTORED_DIRECTION: Record<UnfactoredElement, 'lower' | 'upper' | null> = { B: 'lower', Co: 'upper', V: null };

/** the book facts behind each element's direction (shown with the partial product) */
export const UNFACTORED_FACTS: Record<UnfactoredElement, readonly string[]> = {
  B: ['boron-effect'],
  Co: ['cobalt-lowers-hardenability'],
  V: ['undissolved-carbide', 'vanadium-effect'],
};

export interface PartialProduct {
  /** base DI x the factors that exist */
  value: number;
  excluded: AlloyElement[];
  /** 'lower': DI >= value (B only); 'upper': DI <= value (Co only); null: no direction (V, or B with Co) */
  direction: 'lower' | 'upper' | null;
  /** the book's words for each excluded element */
  provenance: ProvenanceItem[];
}

export interface IdealDiameterResult extends Result {
  steps: DIStep[];
  /** product of the factors that do exist, when an element without a book factor (B, Co, V) is present */
  partial?: PartialProduct;
}

/** direction of the partial product for the excluded elements (all must agree; V has none) */
export function partialDirection(excluded: readonly UnfactoredElement[]): 'lower' | 'upper' | null {
  const dirs = new Set(excluded.map((e) => UNFACTORED_DIRECTION[e]));
  if (dirs.size !== 1) return null;
  return [...dirs][0]!;
}

/**
 * DI = base DI x product of the factors, with every step (value, source, audit flag).
 * `present` lists B, Co or V marked present without an amount (the book gives them no factor in any case).
 */
export function idealDiameter(composition: Composition, grainSize: number, present: readonly UnfactoredElement[] = []): IdealDiameterResult {
  const unit = 'in';
  const b = baseDI(composition.C, grainSize);
  const steps: DIStep[] = [{ key: 'base', result: b, auditIds: b.warnings.flatMap((w) => (w.auditId ? [w.auditId] : [])) }];
  for (const el of ALLOY_ELEMENTS) {
    const wt = composition[el];
    if ((el === 'B' || el === 'Co' || el === 'V') && present.includes(el) && !(wt !== undefined && wt > 0)) {
      const f = unfactoredFactor(el);
      steps.push({ key: el, result: f, auditIds: [] });
      continue;
    }
    if (wt === undefined) continue;
    if (wt === 0 && el !== 'S' && el !== 'P') continue;
    const f = factor(el, wt);
    steps.push({ key: el, result: f, auditIds: f.auditIds });
  }
  const warnings = mergeWarnings(...steps.map((s) => s.result.warnings));
  const missing = steps.filter((s) => s.result.value == null);
  const provenance = mergeProvenance(
    [{ badge: 'computed', formula: FORMULAS.idealDiameterProduct(steps.slice(1).map((s) => s.key)) }],
    ...steps.map((s) => s.result.provenance),
  );
  if (missing.length === 0) {
    const value = steps.reduce((acc, s) => acc * s.result.value!, 1);
    return { value, unit, provenance, warnings, steps };
  }
  const excluded = missing.map((s) => s.key).filter((k): k is AlloyElement => k !== 'base');
  const onlyUnfactored = b.value != null && missing.every((s) => s.key === 'B' || s.key === 'Co' || s.key === 'V');
  let partial: PartialProduct | undefined;
  if (onlyUnfactored) {
    const ex = excluded as UnfactoredElement[];
    partial = {
      value: steps.filter((s) => s.result.value != null).reduce((acc, s) => acc * s.result.value!, 1),
      excluded,
      direction: partialDirection(ex),
      provenance: ex.flatMap((e) => UNFACTORED_FACTS[e].map((id) => ({ badge: fact(id).provenance, source: fact(id).source }))),
    };
  }
  return { value: null, unit, provenance, warnings, steps, ...(partial ? { partial } : {}) };
}

/* ------------------------------------------------------------------ */
/* curves for the factors page                                        */
/* ------------------------------------------------------------------ */

/** base DI against carbon for one grain size, sampled where the book covers it (Table 6.3 or Figure 6.11) */
export function baseDICurve(grainSize: number, step = 0.01): { C: number; DI: number }[] {
  const out: { C: number; DI: number }[] = [];
  for (let i = 0; i <= Math.round(1 / step); i++) {
    const C = Number((i * step).toFixed(6));
    const r = baseDI(C, grainSize);
    if (r.value != null) out.push({ C, DI: r.value });
  }
  return out;
}

/** wt% range the book covers for an element: Table 6.3 up to its last row, then the drawn Figure 6.12 line */
export function bookRange(el: TableElement): { tableEnd: number; figureEnd: number; end: number } {
  const t = tableEnd(el);
  const f = figureEnd(el);
  return { tableEnd: t, figureEnd: f, end: Math.max(t, f) };
}
