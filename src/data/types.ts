/** Shared data types for source data. Values here are data, never computed science. */

export type Provenance = 'book-table' | 'book-text' | 'book-figure' | 'lecture' | 'computed' | 'input' | 'illustrative';

export interface SourceRef {
  document: 'book' | 'lecture04';
  /** 'table' | 'figure' | 'text' item of the source */
  kind: 'table' | 'figure' | 'text';
  /** e.g. 'Table 6.3', 'Figure 6.10(a)', 'Section 6.3.2' */
  id: string;
  /** page number printed on the page (book) or slide footer (lecture) */
  printedPage: number;
  /** 1-based page of the PDF file (book: printed + 16; lecture: printed + 1) */
  pdfPage: number;
}

export const bookRef = (kind: SourceRef['kind'], id: string, printedPage: number): SourceRef => ({
  document: 'book',
  kind,
  id,
  printedPage,
  pdfPage: printedPage + 16,
});

export const lectureRef = (kind: SourceRef['kind'], id: string, printedPage: number): SourceRef => ({
  document: 'lecture04',
  kind,
  id,
  printedPage,
  pdfPage: printedPage + 1,
});

/* ---------------- digitized figures ---------------- */

export interface AxisTick {
  value: number;
  /** position on the PDF page, in PDF points (x for horizontal axes, y for vertical axes; y grows downward) */
  pt: number;
  labelled: boolean;
  /** 'tick' mark, plot 'frame' edge, 'grid' line, or 'text-label' (no mark; position of the printed label) */
  source: 'tick' | 'frame' | 'grid' | 'text-label';
  label?: string;
  usedForCalibration: boolean;
}

export interface FigureAxis {
  quantity: string;
  quantityAr: string;
  unit: string;
  calibration: 'linear-lsq' | 'piecewise-linear';
  ticks: readonly AxisTick[];
  /** largest |calibrated value - tick value| over the ticks used (0 for piecewise) */
  maxCalibrationResidual: number;
  fit?: { unitsPerPt: number; valueAtPt0: number };
}

export interface DigitizedCurve {
  key: string;
  label: string;
  /** parameter of the curve family (H value, grain size, element, radial position) */
  param: number | string;
  /** direction the figure shows y moving as x increases */
  trend: 'increasing' | 'decreasing';
  /** [x, y] in the figure's own axis units, ordered along the drawn curve */
  points: readonly (readonly [number, number])[];
}

export interface ReadingUncertainty {
  /** half-width of the reading band, in x-axis units */
  x: number;
  /** half-width of the reading band, in y-axis units */
  y: number;
  components: {
    xTickResidual: number;
    yTickResidual: number;
    xModel: number;
    yModel: number;
    xStrokeHalfWidth: number;
    yStrokeHalfWidth: number;
  };
  /** Fig 6.10 only: extra x uncertainty above J = 20 (label-to-grid assignment) */
  xAbove20?: number;
}

export interface DigitizedFigure {
  id: string;
  figure: string;
  source: SourceRef;
  provenance: 'book-figure';
  titleAr: string;
  descriptionAr: string;
  method: string;
  x: FigureAxis;
  y: FigureAxis;
  uncertainty: ReadingUncertainty;
  curves: readonly DigitizedCurve[];
  /** developer notes (English, not displayed) */
  notes: readonly string[];
}

/** A dashed construction line the book drew on a figure for its own worked example. */
export interface BookConstruction {
  descriptionAr: string;
  /** values at the dashed line, read with the figure's calibration */
  readX: number;
  readY: number;
  /** what the book prints for that example */
  printed: string;
}

/** Fig 6.10 top scale: cooling rate at 700 °C against the Jominy position below it. */
export interface CoolingRateMark {
  rateCPerS: number;
  /** label centre on the page (PDF pt) */
  pt: number;
  /** Jominy position under the label, 1/16 in */
  J: number;
  JUncertainty: number;
}
