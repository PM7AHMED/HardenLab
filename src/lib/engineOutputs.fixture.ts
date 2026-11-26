/**
 * Test fixture: a broad set of engine results covering every branch that attaches a message or a
 * formula (tables, figures, bounds, out-of-range and invalid input). Used by the Arabic text test
 * (src/lib/engineText.test.ts) and the formula wording test (src/i18n/formula.test.ts).
 * Not imported by the app.
 */
import { fig6_9a } from '../data/book/fig6_9a';
import { bandCheck } from './band';
import { barHardness } from './bar';
import { fiveSteps } from './fiveSteps';
import { baseDI, factor, idealDiameter } from './composition';
import { curveHalfMartensite, curveHardnessAt, figureCurveInches } from './figureCurve';
import { dcFromDI, diFromDc } from './grossmann';
import { analyse, coolingRateAt, diFromJominy, hardness50M, jominyChain, jominyFromDI } from './jominy';
import { selectSteels } from './select';
import { compositionReceipt } from './receipt';
import { barColourProvenance, coolingFrontSchedule, readingsFromBookCurve } from './scene';

export function engineOutputs(): unknown[] {
  const falling = { carbon: 0.4, points: Array.from({ length: 32 }, (_, i) => [i + 1, 20 + 40 * Math.exp(-(i + 1) / 8)] as const) };
  const curves = ['1045', '5145', '6165', '4145'].map((k) => figureCurveInches(fig6_9a, k));
  return [
    baseDI(0.95, 8), baseDI(0.5, 6), baseDI(0.52, 6), baseDI(0.52, 6.5), baseDI(0.2, 4), baseDI(0.33, 4.5), baseDI(0.5, 9), baseDI(0.03, 8), baseDI(NaN, 8),
    ...(['Mn', 'Si', 'Ni', 'Cr', 'Mo', 'S', 'P', 'B', 'Co', 'V'] as const).flatMap((e) => [
      factor(e, 0), factor(e, 0.03), factor(e, 0.55), factor(e, 0.57), factor(e, 1.2), factor(e, 2.3), factor(e, 5), factor(e, -1),
    ]),
    idealDiameter({ C: 0.5, Mn: 0.55, Cr: 1.2, Ni: 2, V: 0.1 }, 6), idealDiameter({ C: 0.5 }, 7),
    dcFromDI(1, Infinity), dcFromDI(2, 0.35), dcFromDI(2, 0.5), dcFromDI(8, 0.35), dcFromDI(2, 0.01), diFromDc(-1, 1), diFromDc(1.3, 1.5),
    hardness50M(0.1), hardness50M(0.4), hardness50M(0.45), hardness50M(0.7), hardness50M(0.8),
    analyse([{ position: 1, hrc: 75 }, { position: 2, hrc: 30 }, { position: 2, hrc: 35 }], 0.4),
    analyse([{ position: 1, hrc: 60 }, { position: 2, hrc: 59 }], 0.4),
    analyse([{ position: 1, hrc: 30 }, { position: 3, hrc: 29 }], 0.4),
    analyse([{ position: 1, hrc: 58 }, { position: 4, hrc: 50 }, { position: 8, hrc: 38 }, { position: 12, hrc: 32 }], 0.4),
    coolingRateAt(6), coolingRateAt(30), coolingRateAt(60),
    diFromJominy(8), jominyFromDI(2),
    jominyChain([{ position: 1, hrc: 60 }, { position: 2, hrc: 59 }], 0.4, 1),
    jominyChain([{ position: 1, hrc: 58 }, { position: 4, hrc: 50 }, { position: 8, hrc: 38 }, { position: 12, hrc: 32 }], 0.4, 1),
    barHardness(falling, 0.47, 'water'), barHardness(falling, 3.9, 'oil'), barHardness(falling, 9, 'water'),
    barHardness({ carbon: 0.4, points: [[5, 40], [6, 38]] }, 2, 'water'),
    selectSteels(2, 0.35), selectSteels(-1, 1),
    ...(['B', 'Co', 'V'] as const).map((el) => compositionReceipt({ composition: { C: 0.4, Mn: 0.8 }, grainSize: 8, present: [el], H: 1 })),
    compositionReceipt({ composition: { C: 0.4, Mn: 0.8 }, grainSize: 8, present: ['B', 'Co'], H: 0.35 }),
    compositionReceipt({ composition: { C: 0.5, Mn: 1.4 }, grainSize: 8, H: 0.35 }),
    ...curves.flatMap((c) => [curveHardnessAt(c, 0.3), curveHardnessAt(c, 0), curveHalfMartensite(c, 0.45)]),
    bandCheck(1, 50), bandCheck(0.01, 60),
    fiveSteps({ readings: [1, 2, 3, 4, 6, 8].map((J, i) => ({ positionIn: J / 16, hrc: [59, 54, 50, 46, 40, 35][i]! })), carbonWt: 0.4, quenchKey: '0.35' }),
    fiveSteps({ readings: [{ positionIn: 1 / 16, hrc: 60 }, { positionIn: 2 / 16, hrc: 75 }], carbonWt: 0.4, quenchKey: '∞' }),
    fiveSteps({ readings: [{ positionIn: 1 / 16, hrc: 30 }], carbonWt: 0.95, quenchKey: '0.02' }),
    coolingFrontSchedule(), barColourProvenance, readingsFromBookCurve(curves[0]!),
  ];
}
