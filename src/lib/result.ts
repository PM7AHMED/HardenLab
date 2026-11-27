/**
 * Common result shape of the hardenability engine (pure, no React).
 * Every science function returns { value, unit, provenance[], warnings[] } so the UI can show
 * one badge per source and the chain of steps that produced a value.
 */
import { ar } from './arabicText';
import type { Provenance, SourceRef } from '../data/types';
import { digits } from '../i18n/digits';

export interface ProvenanceItem {
  badge: Provenance;
  source?: SourceRef;
  /** the formula used, built by src/lib/formulas.ts ('computed' items always carry one) */
  formula?: string;
  /** reading uncertainty of a digitized figure, in that figure's axis units */
  uncertainty?: { x: number; y: number; xUnit: string; yUnit: string };
  /** short label shown next to the badge (Arabic, isolated with ar()) */
  noteAr?: string;
}

export type WarningCode =
  | 'OUT_OF_BOOK_RANGE' // outside the range a table or drawn curve covers: never extrapolated
  | 'OUT_OF_DATA_RANGE' // outside the user's Jominy readings
  | 'INVALID_INPUT'
  | 'AUDITED_VALUE' // a value recorded in src/data/audit.ts was used
  | 'NO_BOOK_FACTOR' // the book gives no multiplying factor for the element
  | 'HIGH_CARBON' // above 0.90% C (Table 6.3 ends; hardenability falls above 0.8% C)
  | 'LOW_CONFIDENCE' // depends on Jominy positions above 20 on Fig 6.10
  | 'READING_RISE'
  | 'HRC_OUT_OF_RANGE'
  | 'FEW_READINGS'
  | 'DUPLICATE_POSITION'
  | 'DEEP_HARDENING'
  | 'SHALLOW_HARDENING'
  | 'CHART_CONDITIONS' // the conditions a chart was drawn for
  | 'BY_DEFINITION' // a value taken from a definition in the text, not from the drawing
  | 'SECONDARY_SOURCE' // the lecture was used where the book gives no value
  | 'NOT_DETERMINED'; // a comparison could not be decided from the book's charts

export interface EngineWarning {
  code: WarningCode;
  level: 'info' | 'warning';
  messageAr: string;
  auditId?: string;
  source?: SourceRef;
  /** Jominy positions (1/16 in) of the readings the warning concerns, so the UI can show it beside them */
  at?: number[];
}

/** When the exact value is outside a chart but monotonicity still bounds it. */
export interface Bound {
  /** the value is larger than this */
  lower?: number;
  /** the value is smaller than this */
  upper?: number;
}

export interface Result<T = number> {
  value: T | null;
  unit: string;
  provenance: ProvenanceItem[];
  warnings: EngineWarning[];
  bound?: Bound;
  /** spread of the value carried from an input's precision (e.g. J50 +/- u): [low, high], same unit */
  range?: [number, number];
}

export const warn = (code: WarningCode, messageAr: string, extra: Partial<EngineWarning> = {}): EngineWarning => ({
  code,
  level: 'warning',
  messageAr: ar(messageAr),
  ...extra,
});

export const info = (code: WarningCode, messageAr: string, extra: Partial<EngineWarning> = {}): EngineWarning => ({
  code,
  level: 'info',
  messageAr: ar(messageAr),
  ...extra,
});

/** A message whose text is already isolated (e.g. a book fact's textAr). */
export const infoIsolated = (code: WarningCode, messageAr: string, extra: Partial<EngineWarning> = {}): EngineWarning => ({
  code,
  level: 'info',
  messageAr,
  ...extra,
});

export const nullResult = <T = number>(unit: string, warnings: EngineWarning[], provenance: ProvenanceItem[] = [], bound?: Bound): Result<T> => ({
  value: null,
  unit,
  provenance,
  warnings,
  ...(bound && (bound.lower !== undefined || bound.upper !== undefined) ? { bound } : {}),
});

/** Round for messages and formula strings only (values themselves are never rounded); same digits as the UI format helper. */
export const fmt = (v: number, d = 3): string => digits(v, { digits: d });

/** Merge provenance lists without duplicating identical items. */
export function mergeProvenance(...lists: (readonly ProvenanceItem[])[]): ProvenanceItem[] {
  const out: ProvenanceItem[] = [];
  const seen = new Set<string>();
  for (const list of lists)
    for (const p of list) {
      const key = JSON.stringify([p.badge, p.source?.id, p.source?.document, p.formula]);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(p);
    }
  return out;
}

export function mergeWarnings(...lists: (readonly EngineWarning[])[]): EngineWarning[] {
  const out: EngineWarning[] = [];
  const seen = new Set<string>();
  for (const list of lists)
    for (const w of list) {
      const key = `${w.code}|${w.auditId ?? ''}|${w.messageAr}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(w);
    }
  return out;
}
