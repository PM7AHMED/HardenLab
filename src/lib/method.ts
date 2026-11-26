/**
 * The method summary shown on the sources page: the formulas the engine uses, each built by the formula
 * catalogue (never a literal here), with the source it rests on; and the comparisons between the book and the
 * lecture where both give a value.
 */
import { bookFacts } from '../data/book/bookFacts';
import { TABLE6_3_ELEMENTS } from '../data/book/table6_3';
import { fig6_10aCoolingRateScale } from '../data/book/fig6_10a';
import { jominyCoolingRates, jominyQuenchTime } from '../data/lecture/lecture04';
import { coolingRateAt } from './jominy';
import { FORMULAS } from './formulas';
import type { ProvenanceItem, Result } from './result';

const factProv = (id: string): ProvenanceItem => {
  const f = bookFacts.find((x) => x.id === id)!;
  return { badge: f.provenance, source: f.source };
};

export type MethodFormulaId = 'idealDiameter' | 'biot' | 'halfTemperature' | 'hardenedDepth';

export interface MethodFormula {
  id: MethodFormulaId;
  /** the symbolic form, shown left to right */
  symbolic: string;
  provenance: ProvenanceItem[];
}

export const METHOD_FORMULAS: readonly MethodFormula[] = [
  {
    id: 'idealDiameter',
    symbolic: FORMULAS.idealDiameterProduct(TABLE6_3_ELEMENTS),
    provenance: [{ badge: 'computed', formula: FORMULAS.idealDiameterProduct(TABLE6_3_ELEMENTS) }, factProv('S-P-factors-unity')],
  },
  {
    id: 'biot',
    symbolic: FORMULAS.biotNumber(),
    provenance: [{ badge: 'computed', formula: FORMULAS.biotNumber() }, factProv('severity-H-definition')],
  },
  {
    id: 'halfTemperature',
    symbolic: FORMULAS.halfTemperature(),
    provenance: [{ badge: 'computed', formula: FORMULAS.grossmannModel() }, factProv('ideal-quench-definition')],
  },
  {
    id: 'hardenedDepth',
    symbolic: FORMULAS.barVerdict(),
    provenance: [{ badge: 'computed', formula: FORMULAS.barVerdict() }, factProv('half-martensite-zone')],
  },
];

export interface CoolingRateComparisonRow {
  /** Jominy position, 1/16 in */
  J: number;
  /** the lecture's printed rate, °C/s */
  lecture: number;
  /** the book's Figure 6.10 top scale at the same position */
  book: Result;
}

/** cooling rate at every position of the lecture's table, against the book's scale (Figure 6.10) */
export function coolingRateComparison(): CoolingRateComparisonRow[] {
  return jominyCoolingRates.rows.map((r) => ({ J: r.sixteenths, lecture: r.rateCPerS, book: coolingRateAt(r.sixteenths) }));
}

/** the Jominy positions the book's scale labels (for the comparison table's caption) */
export const bookRateScaleRange = (): [number, number] => {
  const Js = fig6_10aCoolingRateScale.map((m) => m.J);
  return [Math.min(...Js), Math.max(...Js)];
};

export const quenchTimes = jominyQuenchTime;
