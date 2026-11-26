// Every formula the engine can attach to a value has an Arabic wording (src/i18n/formula.ts).
import { describe, expect, it } from 'vitest';
import { checkArabicText } from '../lib/arabicText';
import { engineOutputs } from '../lib/engineOutputs.fixture';
import { FORMULAS, type FormulaId } from '../lib/formulas';
import { FORMULA_AR, formulaAr, formulaIdOf } from './formula';

/** sample arguments per catalogue entry; a new entry without samples fails the typecheck */
const SAMPLES: { [K in FormulaId]: Parameters<(typeof FORMULAS)[K]>[] } = {
  h50LectureRows: [[]],
  h50BetweenSources: [[58, 0.7, 54, 0.8]],
  j50Crossing: [[45], [41.666]],
  j50Precision: [[]],
  coolingRateLog: [[]],
  notEvaluatedForBound: [[]],
  baseDIRows: [[['0.50', '0.55'], 6]],
  baseDIColumns: [[6, 7, 0.5]],
  baseDIFigure: [[[4, 5]], [[5]]],
  factorBelowTable: [[0.05, 1.035]],
  factorTableRows: [[['0.50', '0.55'], 'Mn']],
  factorFigureScaled: [[1.8, 4.9, 1.23456, 1.0987]],
  idealDiameterProduct: [[['Mn', 'Cr']], [[]]],
  halfMartensiteOnCurve: [[45]],
  grossmannModel: [[]],
  biotNumber: [[]],
  halfTemperature: [[]],
  fig66LogH: [[[0.2, 0.35]], [[2, Infinity]]],
  fig66Inverse: [[]],
  barVerdict: [[]],
  throughHardenedLimit: [[]],
  barEquivalent: [[]],
  barProfile: [[]],
  selectSteels: [[]],
  bandCheck: [[0.47], [0.472]],
  sceneCoolingFront: [[]],
  sceneBarColour: [[]],
  unitConversion: [[]],
};

const build = <K extends FormulaId>(id: K, args: Parameters<(typeof FORMULAS)[K]>) =>
  (FORMULAS[id] as (...a: Parameters<(typeof FORMULAS)[K]>) => string)(...args);

describe('formula catalogue', () => {
  const cases = (Object.keys(FORMULAS) as FormulaId[]).flatMap((id) =>
    (SAMPLES[id] as Parameters<(typeof FORMULAS)[typeof id]>[]).map((args) => [id, build(id, args)] as const),
  );
  it('has a wording for every entry', () => expect(Object.keys(FORMULA_AR).sort()).toEqual(Object.keys(FORMULAS).sort()));
  it.each(cases)('%s: %s', (id, formula) => {
    expect(formulaIdOf(formula)).toBe(id);
    const s = formulaAr(formula);
    expect(s).not.toBeNull();
    expect(checkArabicText(s!)).toEqual([]);
  });
});

function collectFormulas(value: unknown, out: Set<string>, seen = new Set<unknown>()): void {
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  for (const [k, v] of Object.entries(value)) {
    if (k === 'formula' && typeof v === 'string') out.add(v);
    else collectFormulas(v, out, seen);
  }
}

describe('formulas the engine emits', () => {
  const found = new Set<string>();
  collectFormulas(engineOutputs(), found);
  it('collects formulas from most catalogue entries', () => {
    const ids = new Set([...found].map(formulaIdOf));
    expect(ids.size).toBeGreaterThanOrEqual(15);
  });
  it.each([...found].map((f) => [f]))('%s', (f) => {
    const s = formulaAr(f);
    expect(s).not.toBeNull();
    expect(checkArabicText(s!)).toEqual([]);
  });
});

/** text after `formula:` up to the end of that property (bracket and string aware) */
function propertyExpressions(src: string): string[] {
  const out: string[] = [];
  const re = /\bformula\s*:/g;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    let i = m.index + m[0].length;
    let depth = 0;
    let quote: string | null = null;
    const start = i;
    for (; i < src.length; i++) {
      const c = src[i]!;
      if (quote) {
        if (c === '\\') i++;
        else if (c === quote) quote = null;
        continue;
      }
      if (c === "'" || c === '"' || c === '`') quote = c;
      else if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) {
        if (depth === 0) break;
        depth--;
      } else if (c === ',' && depth === 0) break;
    }
    out.push(src.slice(start, i).trim());
  }
  return out;
}

/** source text of the app modules that can attach a formula (tests and the catalogue itself excluded) */
const SOURCES = import.meta.glob(['../lib/*.ts', '../components/*.tsx', '../pages/*.tsx', '../state/*.ts', '!**/*.test.ts', '!../lib/formulas.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('no formula outside the catalogue', () => {
  const files = Object.entries(SOURCES);
  it('reads the engine and UI sources', () => expect(files.length).toBeGreaterThan(20));
  const props = files.flatMap(([f, src]) => propertyExpressions(src).map((e) => [f, e] as const));
  it('finds the formula properties', () => expect(props.length).toBeGreaterThanOrEqual(18));
  it.each(props)('%s: %s', (_f, expr) => {
    // the value is built by the catalogue: FORMULAS.x(...) calls (possibly in a ternary), no literal text
    expect(expr).toMatch(/FORMULAS\.\w+\(/);
    expect(expr).not.toMatch(/['"`]/);
  });
  it.each(files.map(([f, src]) => [f, src]))('%s declares no other formula constant', (_f, src) => {
    expect(src).not.toMatch(/_FORMULA\s*=\s*['"`]/);
  });
});
