/**
 * Read-only 'book curves': the four Jominy curves of Figure 6.9(a), p.115, offered next to (never
 * inside) the student's experiments. They carry the 'book-figure' badge and are deeply frozen.
 * Positions are converted to inches (app state unit) through src/lib/units.ts.
 */
import { fig6_9a } from '../data/book/fig6_9a';
import { bookRef, type DigitizedFigure, type SourceRef } from '../data/types';
import { toInches } from '../lib/units';

export interface BookCurve {
  readonly kind: 'book';
  /** 'fig6_9a:1045' */
  readonly id: string;
  readonly steel: string;
  readonly provenance: 'book-figure';
  readonly figure: DigitizedFigure;
  readonly curveKey: string;
  /** carbon wt% from the figure caption */
  readonly carbonWt: number;
  readonly carbonSource: SourceRef;
  readonly scale: 'HRC';
  /** [position in inches, HRC], ordered along the drawn curve */
  readonly points: readonly (readonly [number, number])[];
}

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

/** caption of Fig 6.9(a): "Jominy curves for a set of 0.45% carbon steels" (p.115) */
export const FIG69_CARBON = 0.45;
const captionRef = bookRef('figure', 'Figure 6.9(a)', 115);

export const bookCurves: readonly BookCurve[] = deepFreeze(
  fig6_9a.curves.map(
    (c): BookCurve => ({
      kind: 'book',
      id: `${fig6_9a.id}:${c.key}`,
      steel: c.label,
      provenance: 'book-figure',
      figure: fig6_9a,
      curveKey: c.key,
      carbonWt: FIG69_CARBON,
      carbonSource: captionRef,
      scale: 'HRC',
      points: c.points.map(([x, hrc]) => [toInches(x, fig6_9a.x.unit), hrc] as const),
    }),
  ),
);

export const BOOK_CURVE_ID_PREFIX = `${fig6_9a.id}:`;

export const isBookCurveId = (id: string): boolean => bookCurves.some((c) => c.id === id) || id.startsWith(BOOK_CURVE_ID_PREFIX);

export const bookCurveById = (id: string): BookCurve | undefined => bookCurves.find((c) => c.id === id);
