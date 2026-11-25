/**
 * Parsing of what a student types or pastes as Jominy readings (pure, no React).
 *  - Arabic-Indic (٠-٩) and Persian (۰-۹) digits are accepted and read as Western digits.
 *  - '٫' (Arabic decimal separator) and ',' are read as the decimal point.
 *  - Pasted blocks from a spreadsheet: one reading per line, cells split by tabs, ';' or spaces.
 *    One numeric cell = HRC only (positions continue from the next position);
 *    two or more = position then HRC. Lines without numbers (headers) are skipped.
 * Positions are returned in inches (app state unit), converted through units.ts.
 */
import { mmToInches, sixteenthsToInches, inchesToMm, inchesToSixteenths } from './units';

export type PositionInputUnit = 'sixteenths' | 'mm';

const DIGIT_MAP: Record<string, string> = {};
'٠١٢٣٤٥٦٧٨٩'.split('').forEach((d, i) => (DIGIT_MAP[d] = String(i)));
'۰۱۲۳۴۵۶۷۸۹'.split('').forEach((d, i) => (DIGIT_MAP[d] = String(i)));

/** Replace Arabic-Indic / Persian digits and decimal separators by their Western forms. */
export function normaliseDigits(s: string): string {
  return s
    .replace(/[٠-٩۰-۹]/g, (d) => DIGIT_MAP[d] ?? d)
    .replace(/[٫,]/g, '.')
    .replace(/[−–]/g, '-')
    .replace(/[⁦⁩‎‏]/g, '');
}

/** A finite number from user text, or null ("٥٤٫٥" -> 54.5). */
export function parseNumber(text: string): number | null {
  const s = normaliseDigits(text).trim();
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

export const positionToInches = (value: number, unit: PositionInputUnit): number =>
  unit === 'mm' ? mmToInches(value) : sixteenthsToInches(value);

export const inchesToPosition = (inch: number, unit: PositionInputUnit): number =>
  unit === 'mm' ? inchesToMm(inch) : inchesToSixteenths(inch);

/** Reading interval along the bar (book p.114): 1/16 in, or 1/32 in near the quenched end. */
export const stepInches = (halfStep: boolean): number => (halfStep ? 1 / 32 : 1 / 16);

/** Position of the next reading: one step after the farthest reading (or one step from the end). */
export function nextPositionIn(readings: readonly { positionIn: number }[], halfStep: boolean): number {
  const step = stepInches(halfStep);
  if (readings.length === 0) return step;
  const last = Math.max(...readings.map((r) => r.positionIn));
  // keep positions on the 1/32 in grid so repeated additions do not drift
  return Math.round((last + step) * 32) / 32;
}

export interface PastedReadings {
  readings: { positionIn: number; hrc: number }[];
  /** lines that held text but no usable reading */
  skipped: number;
}

/** True when pasted text holds more than one value (several lines or several cells). */
export const isBlockPaste = (text: string): boolean => /[\n\t;]/.test(text.trim());

export function parsePastedReadings(text: string, unit: PositionInputUnit, startIn: number, halfStep: boolean): PastedReadings {
  const out: { positionIn: number; hrc: number }[] = [];
  let skipped = 0;
  let next = startIn;
  const step = stepInches(halfStep);
  for (const raw of normaliseDigits(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const cells = line
      .split(/[\t;]+|\s{1,}/)
      .map((c) => c.trim())
      .filter(Boolean);
    const nums = cells.map(parseNumber);
    const values = nums.filter((v): v is number => v != null);
    if (values.length === 0 || values.length !== cells.length) {
      skipped++;
      continue;
    }
    if (values.length === 1) {
      out.push({ positionIn: next, hrc: values[0]! });
    } else {
      const positionIn = positionToInches(values[0]!, unit);
      if (!(positionIn >= 0)) {
        skipped++;
        continue;
      }
      out.push({ positionIn, hrc: values[1]! });
      next = positionIn;
    }
    next = Math.round((next + step) * 1e9) / 1e9;
  }
  return { readings: out, skipped };
}
