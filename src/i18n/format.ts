/**
 * The one number format helper of the UI (CLAUDE.md). Every displayed number goes through here:
 *  - Western digits only, '.' as decimal point, no grouping
 *  - wrapped in an LTR isolate (U+2066 ... U+2069) so it keeps its order inside Arabic text
 *  - lengths are shown in inch and mm together
 * Values are rounded for display only; the value itself is never changed.
 */
import { ar, LRI, PDI } from '../lib/arabicText';
import type { SourceRef } from '../data/types';
import { inchesToMm, inchesToSixteenths } from '../lib/units';

/** shown when a value is absent (null, undefined, NaN) */
export const NO_VALUE = '—';

export const isolate = (s: string): string => `${LRI}${s}${PDI}`;

export interface NumberOptions {
  /** decimals after rounding (default 2) */
  digits?: number;
  /** drop trailing zeros (default true) */
  trim?: boolean;
  /** prefix '+' for positive values */
  sign?: boolean;
}

/** Plain digits without the isolate (for building a larger LTR run). */
export function digits(value: number, { digits: d = 2, trim = true, sign = false }: NumberOptions = {}): string {
  if (Number.isNaN(value)) return NO_VALUE;
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '−∞';
  let s = value.toFixed(d);
  if (trim && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); // no "-0"
  if (s.startsWith('-')) return '−' + s.slice(1);
  return sign && value > 0 ? '+' + s : s;
}

/** A number, isolated. */
export function formatNumber(value: number | null | undefined, opts: NumberOptions = {}): string {
  if (value == null || Number.isNaN(value)) return NO_VALUE;
  return isolate(digits(value, opts));
}

/** A number with its unit, as one isolated run: "57.6 HRC". */
export function formatQuantity(value: number | null | undefined, unit: string, opts: NumberOptions = {}): string {
  if (value == null || Number.isNaN(value)) return NO_VALUE;
  return isolate(unit ? `${digits(value, opts)} ${unit}` : digits(value, opts));
}

export type ComparisonOp = '<' | '>' | '≤' | '≥' | '=';

/**
 * A comparison as ONE isolated run, e.g. "35.1 HRC < 45 HRC". The operator never sits outside an isolate,
 * so the expression keeps its left-to-right order inside Arabic text (checkArabicText enforces this).
 * Show it inside <Expr> so it never wraps.
 */
export function formatComparison(left: number, op: ComparisonOp, right: number, unit = '', opts: NumberOptions = {}): string {
  const u = unit ? ` ${unit}` : '';
  return isolate(`${digits(left, opts)}${u} ${op} ${digits(right, opts)}${u}`);
}

/** A percentage without a space, with an optional symbol after it: "0.45% C", "1.40% Mn". */
export function formatPercent(value: number | null | undefined, symbol = '', opts: NumberOptions = {}): string {
  if (value == null || Number.isNaN(value)) return NO_VALUE;
  return isolate(`${digits(value, opts)}%${symbol ? ' ' + symbol : ''}`);
}

/** A symbol against a number as ONE isolated run, e.g. "DI ≥ 0.73 in" (show it inside <Expr>). */
export function formatSymbolComparison(symbol: string, op: ComparisonOp, value: number, unit = '', opts: NumberOptions = {}): string {
  return isolate(`${symbol} ${op} ${digits(value, opts)}${unit ? ' ' + unit : ''}`);
}

/** "± 0.48 HRC" */
export function formatPlusMinus(value: number, unit: string, opts: NumberOptions = {}): string {
  return isolate(`± ${digits(Math.abs(value), opts)}${unit ? ' ' + unit : ''}`);
}

/** A length in inches shown with its mm value: "0.375 in (9.53 mm)". */
export function formatInchMm(inch: number | null | undefined, inchDigits = 3, mmDigits = 2): string {
  if (inch == null || Number.isNaN(inch)) return NO_VALUE;
  return isolate(`${digits(inch, { digits: inchDigits })} in (${digits(inchesToMm(inch), { digits: mmDigits })} mm)`);
}

/** A Jominy position from inches: "J = 6" (sixteenths of an inch). */
export function formatJominy(inch: number | null | undefined, d = 2): string {
  if (inch == null || Number.isNaN(inch)) return NO_VALUE;
  return isolate(`J = ${digits(inchesToSixteenths(inch), { digits: d })}`);
}

/** A date in Arabic words with Western digits. */
export function formatDate(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return NO_VALUE;
  const s = new Intl.DateTimeFormat('ar-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(t));
  // isolate the digit runs inside the Arabic date
  return s.replace(/[0-9]+/g, (m) => isolate(m));
}

/* ---------------- source references ---------------- */

const DOC_AR: Record<SourceRef['document'], string> = {
  book: 'كتاب المقرر',
  lecture04: ar('المحاضرة 04'),
};

/** "الشكل 6.9(a)" for 'Figure 6.9(a)'; English item names become Arabic words before isolated numbers. */
export function sourceItemAr(id: string): string {
  const words: [RegExp, string][] = [
    [/^Figures? /, 'الشكل '],
    [/^Tables? /, 'الجدول '],
    [/^Sections? /, 'القسم '],
    [/^Example /, 'المثال '],
    [/^Page /, 'الصفحة '],
    [/^Introduction$/, 'مقدمة الفصل'],
  ];
  return id
    .split(/\s*\/\s*|\s+and\s+/)
    .map((part) => {
      for (const [re, w] of words) {
        if (!re.test(part)) continue;
        const rest = part.replace(re, '');
        return rest ? w + isolate(rest) : w;
      }
      return isolate(part);
    })
    .join('، ');
}

/** "كتاب المقرر، الشكل 6.9(a)" */
export const sourceDocumentAr = (s: SourceRef): string => DOC_AR[s.document];

/** printed page and PDF page: "ص 115 (صفحة PDF 131)" */
export function sourcePagesAr(s: SourceRef): string {
  return `الصفحة المطبوعة ${isolate(String(s.printedPage))}، صفحة الملف ${isolate(`PDF ${s.pdfPage}`)}`;
}
