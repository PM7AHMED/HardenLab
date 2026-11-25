/** Unit conversions. Internal length unit: inch. */
import { FORMULAS } from './formulas';
export const MM_PER_INCH = 25.4;
/** one Jominy unit = 1/16 in = 1.5875 mm */
export const INCH_PER_SIXTEENTH = 1 / 16;
export const MM_PER_SIXTEENTH = MM_PER_INCH / 16;

export const sixteenthsToInches = (j: number): number => j * INCH_PER_SIXTEENTH;
export const inchesToSixteenths = (inch: number): number => inch / INCH_PER_SIXTEENTH;
export const inchesToMm = (inch: number): number => inch * MM_PER_INCH;
export const mmToInches = (mm: number): number => mm / MM_PER_INCH;

/** "0.3125 in (7.94 mm)"; inch and mm are always shown together */
export function formatInchMm(inch: number, inchDigits = 3, mmDigits = 1): string {
  return `${inch.toFixed(inchDigits)} in (${inchesToMm(inch).toFixed(mmDigits)} mm)`;
}

/** Convert a value in a data file's axis unit ('in', 'mm', '1/16 in') to inches. */
export function toInches(value: number, unit: string): number {
  switch (unit) {
    case 'in':
      return value;
    case 'mm':
      return mmToInches(value);
    case '1/16 in':
      return sixteenthsToInches(value);
    default:
      throw new Error(`toInches: unknown length unit '${unit}'`);
  }
}

/** formula shown with every displayed unit conversion ('computed' badge) */
export const CONVERSION_FORMULA = FORMULAS.unitConversion();
