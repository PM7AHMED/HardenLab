/**
 * The five steps of lecture 04 p.7 ("Determination of Hardenability from Jominy Curve"), computed for one
 * student experiment, with the book route between steps 3 and 5 made explicit:
 *   1) Jominy curve (the readings)  2) hardness of 50% martensite for C  3) J50
 *   [book route] J50 -> DI from Figure 6.8 (p.114)
 *   4) quench severity H from Table 6.1 (p.113)  5) Dc from Figure 6.6 (p.113), with the conduction model beside it.
 * Dc is also given for a poor water quench (H = 1.0) and a good oil quench (H = 0.35) for comparison.
 * Positions come in inches (app state) and are converted through units.ts.
 */
import { table6_1, type QuenchMediumRow } from '../data/book/table6_1';
import { bookFacts } from '../data/book/bookFacts';
import { lectureRef } from '../data/types';
import { fig6_10aCoolingRateScale, fig6_10a } from '../data/book/fig6_10a';
import { validH, type GrossmannResult } from './grossmann';
import { coolingRateAt, jominyChain, type CoolingRateResult, type J50Result, type MediumDc } from './jominy';
import type { EngineWarning, ProvenanceItem, Result } from './result';
import { FORMULAS } from './formulas';
import { inchesToSixteenths } from './units';

/** lecture 04 p.7: the five numbered steps this page follows */
export const LECTURE_STEPS_SOURCE = lectureRef('text', 'Determination of Hardenability from Jominy Curve', 7);

/** H values of Table 6.1 shown for a quick comparison (poor water quench, good oil quench). */
export const COMPARISON_H = [1.0, 0.35] as const;

/* ---------------- Table 6.1 choice ---------------- */

export interface QuenchChoice {
  /** the H printed in Table 6.1 ('0.35', '∞'); kept as the student's choice */
  key: string;
  row: QuenchMediumRow;
  /** H is inside what Figure 6.6 draws (or H = ∞, which uses the definition DI = Dc) */
  inFigure: boolean;
  provenance: ProvenanceItem[];
}

export function quenchChoices(): QuenchChoice[] {
  return table6_1.rows.map((row) => ({
    key: row.printedH,
    row,
    inFigure: validH(row.H) === null,
    provenance: [{ badge: 'book-table', source: table6_1.source }],
  }));
}

export const quenchChoice = (key: string | null | undefined): QuenchChoice | null =>
  key == null ? null : (quenchChoices().find((c) => c.key === key) ?? null);

/* ---------------- the chain ---------------- */

export interface ReadingRow {
  positionIn: number;
  /** position in sixteenths of an inch */
  J: number;
  hrc: number;
  /** cooling rate at 700 °C at this position (Figure 6.10 top scale) */
  rate: CoolingRateResult;
  /** validation warnings that point at this reading */
  warnings: EngineWarning[];
}

export type ChainStatus =
  | 'no-readings' // nothing to analyse yet
  | 'no-carbon' // step 2 needs the carbon content
  | 'carbon-out-of-range' // no source gives the 50% martensite hardness for this C
  | 'deep' // every reading is above the 50% martensite hardness
  | 'shallow' // the first reading is already below it
  | 'ok';

export interface FiveSteps {
  status: ChainStatus;
  /** step 1: the readings, sorted, with their cooling rates */
  readings: ReadingRow[];
  /** validation warnings that do not point at one reading (few readings, uneven spacing) */
  generalWarnings: EngineWarning[];
  /** step 2 (null until the carbon content is given) */
  h50: Result | null;
  /** step 3 */
  j50: J50Result | null;
  /** book route: J50 -> DI, Figure 6.8 */
  di: Result | null;
  /** step 4 */
  quench: QuenchChoice | null;
  /** step 5: Dc for the chosen H, Figure 6.6, with the model cross-check */
  dc: GrossmannResult | null;
  /** Dc for H = 1.0 and H = 0.35 */
  comparison: MediumDc[];
}

const READING_CODES = new Set(['HRC_OUT_OF_RANGE', 'DUPLICATE_POSITION', 'READING_RISE']);

export interface FiveStepsInput {
  readings: readonly { positionIn: number; hrc: number }[];
  carbonWt: number | null;
  quenchKey: string | null;
}

export function fiveSteps({ readings, carbonWt, quenchKey }: FiveStepsInput): FiveSteps {
  const quench = quenchChoice(quenchKey);
  const sorted = [...readings].sort((a, b) => a.positionIn - b.positionIn);
  const pts = sorted.map((r) => ({ position: inchesToSixteenths(r.positionIn), hrc: r.hrc }));
  // validation warnings do not depend on carbon; run the analysis even before C is known
  const C = carbonWt ?? NaN;
  const chain = jominyChain(pts, C, quench?.row.H ?? null);
  const all = chain.j50.warnings;
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  const rows: ReadingRow[] = sorted.map((r) => {
    const J = inchesToSixteenths(r.positionIn);
    return {
      positionIn: r.positionIn,
      J,
      hrc: r.hrc,
      rate: coolingRateAt(J),
      warnings: all.filter((w) => READING_CODES.has(w.code) && w.at?.some((x) => near(x, J))),
    };
  });
  const generalWarnings = all.filter((w) => w.code === 'FEW_READINGS' || w.code === 'UNEVEN_SPACING');

  const base = { readings: rows, generalWarnings, quench };
  if (rows.length === 0)
    return { ...base, status: 'no-readings', h50: null, j50: null, di: null, dc: null, comparison: [] };
  if (carbonWt == null || !Number.isFinite(carbonWt))
    return { ...base, status: 'no-carbon', h50: null, j50: null, di: null, dc: null, comparison: [] };
  const h50 = chain.j50.hardness50M;
  if (h50.value == null) return { ...base, status: 'carbon-out-of-range', h50, j50: null, di: null, dc: null, comparison: [] };

  const status: ChainStatus = chain.j50.relation === '>' ? 'deep' : chain.j50.relation === '<' ? 'shallow' : 'ok';
  const comparison = COMPARISON_H.map((h) => chain.dcByMedium.find((m) => m.H === h)!).filter(Boolean);
  return { ...base, status, h50, j50: chain.j50, di: chain.di, dc: chain.dcChosen, comparison };
}

/* ---------------- Figure 6.10 top scale (chart axis) ---------------- */

export interface RateTick {
  J: number;
  rateCPerS: number;
}

/** The labelled marks of the top scale of Figure 6.10(a) that fall inside [0, maxJ]. */
export function coolingRateTicks(maxJ: number): RateTick[] {
  return fig6_10aCoolingRateScale.filter((m) => m.J <= maxJ + 1e-9).map((m) => ({ J: m.J, rateCPerS: m.rateCPerS }));
}

export const coolingRateScaleProvenance: ProvenanceItem[] = [
  {
    badge: 'book-figure',
    source: fig6_10a.source,
    uncertainty: { x: fig6_10a.uncertainty.x, y: 0, xUnit: '1/16 in', yUnit: '°C/s' },
  },
];

/** provenance of a position typed by the student and shown in J and mm */
export const positionProvenance: ProvenanceItem[] = [{ badge: 'input', formula: FORMULAS.unitConversion() }];

const procedure = bookFacts.find((f) => f.id === 'jominy-procedure')!;
/** the reading interval (1/16 in, 1/32 in near the quenched end) is stated in the book, p.114 */
export const readingStepProvenance: ProvenanceItem[] = [{ badge: procedure.provenance, source: procedure.source }];
