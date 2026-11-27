/**
 * Digits of a displayed number (Western digits, '.' decimal point, no grouping, U+2212 minus). The one rule
 * behind src/i18n/format.ts; kept without imports so src/lib (engine messages and formula strings) can use it too.
 */

/** shown when a value is absent (null, undefined, NaN) */
export const NO_VALUE = '—';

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
