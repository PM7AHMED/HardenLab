// Every UI string follows the Arabic text rules of CLAUDE.md: the static strings of ar.ts, and every engine
// message of engineAr called with sample arguments (a new message without samples fails the typecheck).
import { describe, expect, it } from 'vitest';
import { ar, checkArabicText, LRI } from '../lib/arabicText';
import { engineAr, provenanceAr, t } from './ar';

function collect(value: unknown, path: string, out: [string, string][]): void {
  if (typeof value === 'string') out.push([path, value]);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) collect(v, `${path}.${k}`, out);
}

const strings: [string, string][] = [];
collect(t, 't', strings);
collect(provenanceAr, 'provenanceAr', strings);

type Engine = typeof engineAr;
/** sample arguments for each message function (several where the wording branches on a value); null for plain strings */
const ENGINE_SAMPLES: { [K in keyof Engine]: Engine[K] extends (...a: infer A) => string ? A[] : null } = {
  h50OutOfSources: [[0.2, 0.8]],
  h50FromLecture: null,
  h50BetweenSources: [[0.6, 0.8]],
  fewReadings: [[3, 6], [1, 6]],
  hrcOutOfRange: [[72.5, 1, 20, 70], [15, 24.5, 20, 70]],
  duplicatePosition: [[4]],
  readingRise: [[2.5, 6, 8]],
  shallowHardening: [[45, 1]],
  deepHardening: [[45, 32]],
  fig68JOut: [[40]],
  fig68DIOut: [[7.2]],
  lectureRateOut: null,
  comparisonOnlyNote: null,
  lectureRateComparison: null,
  topScaleNote: null,
  topScaleOut: [[50]],
  above20Uncertainty: [[2.8]],
  auditedCell: [['GS6', '0.50', '0.2380', '0.258'], ['Mn', '0.55', '2.883', '2.833']],
  invalidCarbonOrGrain: null,
  tableEndsAt: [[0.9]],
  grainOutOfBook: [[9, 4, 8], [3.5, 4, 8]],
  tableStartsAt: [[0.05]],
  noTableValue: null,
  fig611Range: [[4, 0.32, 0.75]],
  carbonOutsideFig611: [[['4: 0.32–0.75% C', '5: 0.32–0.83% C']]],
  noBookFactor: [['Co'], ['V'], ['B']],
  invalidElement: [['Mn']],
  fig612StartsAtOne: null,
  beyondTableAndFigure: [['Mo', 1.2, 0.9, 0.62]],
  figureTiedToTable: [[1, 1.84]],
  crLineAudited: null,
  figureTiedNote: null,
  chartConditionsWater: null,
  chartConditionsOil: null,
  diameterOutOfFigure: [[4.5, '6.10(a)', 0.47, 4]],
  dipEnvelope: null,
  notDrawnFaster: [[0.4, 1]],
  notDrawnSlower: [[3.9, 48]],
  equivalentAbove20: [[24.3, 2.8]],
  equivalentOutOfReadings: [[30, 1, 16]],
  partAbove20: null,
  profileNote: null,
  noCentreCovered: null,
  smallestNotHardened: [[0.5]],
  hardenedToLargest: [[4]],
  hOutOfFigure: [[0.02, 0.1, 5], [7, 0.1, 5]],
  modelNote: null,
  definitionNote: null,
  byDefinition: [[1.2, 1.5]],
  interpolatedNote: [[0.35, 0.2, 0.5]],
  onCurveNote: [[1]],
  outOfFig66: [[6.5, 0.2]],
  invalidDI: null,
  invalidDc: null,
  curveNote: [['AISI 4145']],
  outOfDrawnCurve: [[0.1, 2]],
  curveNeverReaches: [[45]],
  invalidDiameter: null,
  table62Average: [[0.45, [{ aisi: '43XX', carbon: 0.4 }, { aisi: '92XX', carbon: 0.55 }]]],
  selectUndetermined: [[['10XX', '13XX']], [['92XX']]],
  noFactorNoBound: null,
};

/** messages are isolated by warn()/info(); badge notes come isolated already */
const isolated = (s: string): string => (s.includes(LRI) ? s : ar(s));
const engineStrings: [string, string][] = [];
for (const key of Object.keys(engineAr) as (keyof Engine)[]) {
  const entry = engineAr[key] as string | ((...a: unknown[]) => string);
  const samples = ENGINE_SAMPLES[key] as unknown[][] | null;
  if (typeof entry === 'string') engineStrings.push([`engineAr.${key}`, isolated(entry)]);
  else for (const [i, args] of (samples ?? []).entries()) engineStrings.push([`engineAr.${key}#${i}`, isolated(entry(...args))]);
}

describe('UI strings', () => {
  it('finds the strings', () => expect(strings.length).toBeGreaterThan(50));
  it.each(strings)('%s', (_p, s) => expect(checkArabicText(s)).toEqual([]));
});

describe('engine messages (engineAr)', () => {
  it('every message function has samples and every plain message is a string', () => {
    for (const key of Object.keys(engineAr) as (keyof Engine)[]) {
      const isFn = typeof engineAr[key] === 'function';
      expect(isFn ? (ENGINE_SAMPLES[key] as unknown[] | null)?.length : ENGINE_SAMPLES[key], key).toEqual(isFn ? expect.any(Number) : null);
    }
    expect(engineStrings.length).toBeGreaterThanOrEqual(Object.keys(engineAr).length);
  });
  it.each(engineStrings)('%s', (_p, s) => expect(checkArabicText(s)).toEqual([]));
});
describe('no UI text outside src/i18n (and the Arabic descriptions of src/data)', () => {
  const SOURCES = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}', '!/src/i18n/**', '!/src/data/**'], {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>;
  /** the Arabic text rules themselves name the letter و */
  const ALLOWED = new Set(['/src/lib/arabicText.ts']);
  /** Arabic letters (punctuation such as ، and ؛ and the digit maps of the readings parser are not words) */
  const LETTER = /[ء-غف-يٱ-ۓ]/;

  it('reads the sources', () => expect(Object.keys(SOURCES).length).toBeGreaterThan(80));
  it('no Arabic word is written in code outside ar.ts', () => {
    const hits: string[] = [];
    for (const [file, src] of Object.entries(SOURCES)) {
      if (ALLOWED.has(file)) continue;
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
      code.split('\n').forEach((line, i) => {
        if (LETTER.test(line)) hits.push(`${file}:${i + 1}`);
      });
    }
    expect(hits).toEqual([]);
  });
});
// formula wordings: src/i18n/formula.test.ts; data strings: src/data/arabic.test.ts; engine outputs: src/lib/engineText.test.ts
