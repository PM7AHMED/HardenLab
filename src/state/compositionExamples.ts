/**
 * The book's worked examples as composition-page inputs (data from src/data/book/bookFacts.ts, never retyped):
 * p.118 (grain size 8, 0.5% C, 0.6% Mn, 1% Cr, 2% Ni) and AISI 8640 at its maximum and minimum composition (p.121).
 */
import { exampleAisi8640, exampleP118 } from '../data/book/bookFacts';
import type { SourceRef } from '../data/types';
import { emptyAmounts, noPresence, type AmountElement, type CompositionInputs } from './compositionStore';

export type ExampleId = 'p118' | 'aisi8640max' | 'aisi8640min';

export interface CompositionExample {
  id: ExampleId;
  inputs: CompositionInputs;
  /** DI the book prints for this example (in) */
  printedDI: number;
  source: SourceRef;
  /** audit entries about this example (src/data/audit.ts) */
  auditIds: readonly string[];
}

const limits8640 = (i: 0 | 1): CompositionInputs => {
  const L = exampleAisi8640.limits;
  const amounts = emptyAmounts();
  for (const el of ['Mn', 'Si', 'Ni', 'Cr', 'Mo'] as const) amounts[el] = L[el][i];
  return { C: L.C[i], grainSize: exampleAisi8640.grainSize, amounts, present: noPresence() };
};

const p118Amounts = (): Record<AmountElement, number | null> => {
  const a = emptyAmounts();
  const c = exampleP118.composition;
  a.Mn = c.Mn;
  a.Cr = c.Cr;
  a.Ni = c.Ni;
  return a;
};

export const COMPOSITION_EXAMPLES: readonly CompositionExample[] = [
  {
    id: 'p118',
    inputs: { C: exampleP118.composition.C, grainSize: exampleP118.grainSize, amounts: p118Amounts(), present: noPresence() },
    printedDI: exampleP118.printedDI,
    source: exampleP118.source,
    auditIds: ['ex118-di-app', 'ex118-cr-factor', 'ex118-ni-factor'],
  },
  {
    id: 'aisi8640max',
    inputs: limits8640(1),
    printedDI: exampleAisi8640.maximum.printedDI,
    source: exampleAisi8640.source,
    auditIds: ['ex8640-base-max', 'ex8640-cr-factor', 'ex8640-product-max'],
  },
  {
    id: 'aisi8640min',
    inputs: limits8640(0),
    printedDI: exampleAisi8640.minimum.printedDI,
    source: exampleAisi8640.source,
    auditIds: ['ex8640-base-min'],
  },
];

const same = (a: number | null | undefined, b: number | null | undefined) => (a ?? null) === (b ?? null);

/** the example the current inputs equal, if any (editing a field leaves the example) */
export function matchExample(s: CompositionInputs): CompositionExample | null {
  return (
    COMPOSITION_EXAMPLES.find(
      (e) =>
        same(e.inputs.C, s.C) &&
        same(e.inputs.grainSize, s.grainSize) &&
        (Object.keys(e.inputs.amounts) as AmountElement[]).every((k) => same(e.inputs.amounts[k], s.amounts[k])) &&
        !s.present.B &&
        !s.present.Co &&
        !s.present.V,
    ) ?? null
  );
}
